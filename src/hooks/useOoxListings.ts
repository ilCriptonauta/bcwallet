import { useCallback, useEffect, useState } from 'react';
import { getOOXClient, OOXApiError, type Listing } from '@/lib/oox';

interface MvxNftMeta {
  identifier: string;
  name?: string;
  collection?: string;
  ticker?: string;
  type?: string;
  url?: string;
  tags?: string[];
  metadata?: {
    description?: string;
    attributes?: Array<{ trait_type?: string; value?: string | number }>;
  };
  media?: Array<{
    url?: string;
    originalUrl?: string;
    thumbnailUrl?: string;
    fileType?: string;
  }>;
}

export interface OoxListedItem extends Listing {
  imageUrl: string;
  originalImageUrl: string;
  thumbnailUrl?: string;
  mimeType?: string;
  displayName: string;
  collectionName: string;
  assetType: 'NFT' | 'SFT';
  description?: string;
  attributes?: { trait_type: string; value: string }[];
  tags?: string[];
}

interface UseOoxListingsProps {
  walletAddress: string | null;
  chainId?: string;
  apiAddress?: string;
  marketplaceContract?: string;
  enabled: boolean;
}

const MVX_CHUNK_SIZE = 50;
const OOX_PAGE_SIZE = 100;
const MAX_LISTINGS = 500;
const CACHE_TTL_MS = 30_000;

const listingsCache = new Map<string, { data: OoxListedItem[]; timestamp: number }>();
const inFlightRequests = new Map<string, Promise<OoxListedItem[]>>();

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isRateLimitError(err: unknown): boolean {
  if (err instanceof OOXApiError && err.status === 429) return true;
  if (err instanceof Error && err.message.toLowerCase().includes('too many requests')) return true;
  return false;
}

async function fetchPageWithRetry(
  oox: ReturnType<typeof getOOXClient>,
  walletAddress: string,
  from: number
) {
  const maxRetries = 3;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await oox.api.getAccountListings(walletAddress, {
        from,
        size: OOX_PAGE_SIZE,
        sort: 'newest',
      });
    } catch (err) {
      if (isRateLimitError(err) && attempt < maxRetries) {
        await sleep(1200 * (attempt + 1));
        continue;
      }
      throw err;
    }
  }
  throw new Error('OOX API rate limit exceeded. Please try again in a moment.');
}

async function loadAccountListings(
  walletAddress: string,
  chainId?: string,
  apiAddress?: string,
  marketplaceContract?: string
): Promise<OoxListedItem[]> {
  const oox = getOOXClient(chainId, marketplaceContract);
  const allRaw: Listing[] = [];
  let from = 0;

  while (allRaw.length < MAX_LISTINGS) {
    if (from > 0) {
      // Gentle pacing between pages to stay well below OOX's 10 req/s limit
      await sleep(250);
    }

    const page = await fetchPageWithRetry(oox, walletAddress, from);
    const pageItems = page.items || [];
    if (pageItems.length === 0) break;

    const activeItems = pageItems.filter((item) => item.isActive !== false);
    allRaw.push(...activeItems);
    from += pageItems.length;

    if (pageItems.length < OOX_PAGE_SIZE || from >= (page.total || 0)) {
      break;
    }
  }

  if (allRaw.length === 0) {
    return [];
  }

  // Enrich with MultiversX API metadata (images, mimeType, names)
  const uniqueIds = Array.from(new Set(allRaw.map((l) => l.identifier)));
  const metaMap = new Map<string, MvxNftMeta>();
  const baseApi = apiAddress || (chainId === 'D' ? 'https://devnet-api.multiversx.com' : 'https://api.multiversx.com');

  for (let i = 0; i < uniqueIds.length; i += MVX_CHUNK_SIZE) {
    const chunk = uniqueIds.slice(i, i + MVX_CHUNK_SIZE);
    try {
      const res = await fetch(`${baseApi}/nfts?identifiers=${encodeURIComponent(chunk.join(','))}&size=${chunk.length}`);
      if (res.ok) {
        const rawNfts = await res.json();
        if (Array.isArray(rawNfts)) {
          for (const raw of rawNfts as MvxNftMeta[]) {
            if (raw?.identifier) {
              metaMap.set(raw.identifier, raw);
            }
          }
        }
      }
    } catch {
      // Non-fatal: fallback to OOX basic fields
    }
  }

  return allRaw.map((listing) => {
    const meta = metaMap.get(listing.identifier);
    const media0 = meta?.media?.[0];
    const fallbackImg = `https://picsum.photos/seed/${listing.identifier}/400/400`;
    const imageUrl = media0?.thumbnailUrl || media0?.url || meta?.url || fallbackImg;
    const originalImageUrl = media0?.url || media0?.originalUrl || meta?.url || imageUrl;
    const assetType: 'NFT' | 'SFT' =
      meta?.type === 'SemiFungibleESDT' || listing.saleType !== 'nft' ? 'SFT' : 'NFT';

    const attributes = Array.isArray(meta?.metadata?.attributes)
      ? meta.metadata.attributes
          .filter((a) => a && a.trait_type && a.value !== undefined)
          .map((a) => ({ trait_type: String(a.trait_type), value: String(a.value) }))
      : undefined;

    return {
      ...listing,
      imageUrl,
      originalImageUrl,
      thumbnailUrl: media0?.thumbnailUrl || undefined,
      mimeType: media0?.fileType,
      displayName: meta?.name || listing.name || listing.identifier,
      collectionName: meta?.ticker?.split('-')[0] || listing.collection.split('-')[0] || listing.collection,
      assetType,
      description: meta?.metadata?.description,
      attributes,
      tags: Array.isArray(meta?.tags) ? meta.tags : undefined,
    };
  });
}

export function useOoxListings({
  walletAddress,
  chainId,
  apiAddress,
  marketplaceContract,
  enabled,
}: UseOoxListingsProps) {
  const [listings, setListings] = useState<OoxListedItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasLoaded, setHasLoaded] = useState(false);

  const fetchListings = useCallback(async (force = false) => {
    if (!walletAddress) {
      setListings([]);
      setHasLoaded(false);
      return;
    }

    const cacheKey = `${walletAddress}:${chainId || '1'}`;
    if (!force) {
      const cached = listingsCache.get(cacheKey);
      if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
        setListings(cached.data);
        setHasLoaded(true);
        setError(null);
        return;
      }
    }

    setIsLoading(true);
    setError(null);

    try {
      let request = inFlightRequests.get(cacheKey);
      if (!request) {
        request = loadAccountListings(walletAddress, chainId, apiAddress, marketplaceContract);
        inFlightRequests.set(cacheKey, request);
      }

      const enriched = await request;
      listingsCache.set(cacheKey, { data: enriched, timestamp: Date.now() });
      setListings(enriched);
      setHasLoaded(true);
    } catch (err: unknown) {
      const msg = isRateLimitError(err)
        ? 'OOX API is temporarily busy. Please click Try Again in a few seconds.'
        : err instanceof Error
          ? err.message
          : 'Failed to load OOX listings.';
      console.warn('OOX listings fetch notice:', msg);
      setError(msg);
    } finally {
      inFlightRequests.delete(cacheKey);
      setIsLoading(false);
    }
  }, [walletAddress, chainId, apiAddress, marketplaceContract]);

  useEffect(() => {
    if (enabled && walletAddress) {
      void fetchListings(false);
    }
  }, [enabled, walletAddress, fetchListings]);

  const removeListingOptimistic = useCallback((auctionId: number) => {
    setListings((prev) => {
      const next = prev.filter((item) => item.auctionId !== auctionId);
      if (walletAddress) {
        listingsCache.set(`${walletAddress}:${chainId || '1'}`, { data: next, timestamp: Date.now() });
      }
      return next;
    });
  }, [walletAddress, chainId]);

  const updateListingPriceOptimistic = useCallback(
    (
      auctionId: number,
      updates: {
        minBid: string;
        maxBid: string | null;
        price: string;
        paymentToken: string;
        paymentTokenDecimals: number;
      }
    ) => {
      setListings((prev) => {
        const next = prev.map((item) =>
          item.auctionId === auctionId
            ? {
                ...item,
                minBid: updates.minBid,
                maxBid: updates.maxBid,
                price: updates.price,
                paymentToken: updates.paymentToken,
                paymentTokenDecimals: updates.paymentTokenDecimals,
              }
            : item
        );
        if (walletAddress) {
          listingsCache.set(`${walletAddress}:${chainId || '1'}`, { data: next, timestamp: Date.now() });
        }
        return next;
      });
    },
    [walletAddress, chainId]
  );

  return {
    listings,
    isLoading,
    error,
    hasLoaded,
    refetch: () => fetchListings(true),
    removeListingOptimistic,
    updateListingPriceOptimistic,
  };
}
