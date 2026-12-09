import {
  OOXClient,
  NETWORKS,
  EGLD,
  GAS,
  MAX_NFTS_PER_LISTING_TX,
  OOXApiError,
  OOXPurchaseError,
  parseAmount,
  formatAmount,
  deadlineFromDays,
  type OOXNetwork,
  type ListParams,
  type BulkListItem,
  type ListedNft,
  type Listing,
} from '@oox-marketplace/sdk-core';

const clientCache = new Map<string, OOXClient>();

export function resolveOOXNetwork(chainId?: string): OOXNetwork {
  return chainId === 'D' ? 'devnet' : 'mainnet';
}

export function getOOXClient(chainId?: string, marketplaceContract?: string): OOXClient {
  const network = resolveOOXNetwork(chainId);
  const resolvedChainId = chainId || NETWORKS[network].chainId;
  const resolvedContract = marketplaceContract || NETWORKS[network].marketplaceContract;
  const cacheKey = `${network}:${resolvedChainId}:${resolvedContract}`;

  const cached = clientCache.get(cacheKey);
  if (cached) return cached;

  const client = new OOXClient({
    network,
    chainId: resolvedChainId,
    marketplaceContract: resolvedContract,
    apiKey: process.env.NEXT_PUBLIC_OOX_API_KEY || undefined,
  });

  clientCache.set(cacheKey, client);
  return client;
}

export function parseNftIdentifier(identifier: string): { collection: string; nftNonce: number } {
  const lastDashIndex = identifier.lastIndexOf('-');
  if (lastDashIndex === -1) {
    throw new Error(`Invalid NFT identifier format: "${identifier}".`);
  }

  const collection = identifier.substring(0, lastDashIndex);
  const nonceHex = identifier.substring(lastDashIndex + 1);
  const nftNonce = parseInt(nonceHex, 16);

  if (!collection || Number.isNaN(nftNonce) || nftNonce <= 0) {
    throw new Error(`Invalid NFT nonce in identifier: "${identifier}".`);
  }

  return { collection, nftNonce };
}

export interface OOXPaymentToken {
  identifier: string;
  ticker: string;
  name?: string;
  decimals: number;
}

/**
 * Exact mainnet payment tokens available on oox.art for NFT/SFT listings,
 * with verified MultiversX identifiers and decimals.
 */
export const DEFAULT_OOX_PAYMENT_TOKENS: OOXPaymentToken[] = [
  { identifier: EGLD, ticker: 'EGLD', name: 'MultiversX eGold', decimals: 18 },
  { identifier: 'ONX-3e51c8', ticker: 'ONX', name: 'OnionX', decimals: 18 },
  { identifier: 'USDC-c76f1f', ticker: 'USDC', name: 'WrappedUSDC', decimals: 6 },
  { identifier: 'BATES-bb3dd6', ticker: 'BATES', decimals: 18 },
  { identifier: 'HYPE-619661', ticker: 'HYPE', decimals: 18 },
  { identifier: 'FEDUP-0994a9', ticker: 'FEDUP', decimals: 18 },
  { identifier: 'RARE-99e8b0', ticker: 'RARE', decimals: 18 },
  { identifier: 'KWAK-469ab0', ticker: 'KWAK', decimals: 18 },
  { identifier: 'JEX-9040ca', ticker: 'JEX', decimals: 18 },
  { identifier: 'TIME-84518f', ticker: 'TIME', decimals: 18 },
  { identifier: 'MAGIC-4798ea', ticker: 'MAGIC', decimals: 18 },
  { identifier: 'ELNK-ab6ea2', ticker: 'ELNK', decimals: 18 },
  { identifier: 'EAPES-014cd7', ticker: 'EAPES', decimals: 18 },
  { identifier: 'PMP-4be439', ticker: 'PMP', decimals: 18 },
  { identifier: 'ROAR-e5185d', ticker: 'ROAR', decimals: 10 },
  { identifier: 'VICTOR-9fa27f', ticker: 'VICTOR', decimals: 18 },
  { identifier: 'PXC-8c1247', ticker: 'PXC', decimals: 8 },
  { identifier: 'LOKD-ff8f08', ticker: 'LOKD', decimals: 6 },
  { identifier: 'DNA-b144d1', ticker: 'DNA', decimals: 18 },
  { identifier: 'REWARD-cf6eac', ticker: 'REWARD', decimals: 8 },
  { identifier: 'XMPH-3af949', ticker: 'XMPH', decimals: 0 },
  { identifier: 'FRIG-e32ca6', ticker: 'FRIG', decimals: 4 },
  { identifier: 'EUG-902041', ticker: 'EUG', decimals: 18 },
  { identifier: 'BONEZ-ff9a73', ticker: 'BONEZ', decimals: 6 },
  { identifier: 'POOPZ-981498', ticker: 'POOPZ', decimals: 18 },
  { identifier: 'UNITYX-3181a2', ticker: 'UNITYX', decimals: 18 },
  { identifier: 'DRAMA-c341d3', ticker: 'DRAMA', decimals: 18 },
  { identifier: 'BOD-204877', ticker: 'BOD', decimals: 18 },
  { identifier: 'OLV-aa679c', ticker: 'OLV', decimals: 18 },
];

let cachedTokens: OOXPaymentToken[] | null = null;

/**
 * Returns the OOX payment tokens validated against @oox-marketplace/sdk-core config.
 * If OOX restricts `config.paymentTokens`, filters the list to the accepted whitelist.
 */
export async function fetchOOXPaymentTokens(chainId?: string): Promise<OOXPaymentToken[]> {
  if (cachedTokens) return cachedTokens;

  try {
    const client = getOOXClient(chainId);
    const config = await client.api.getConfig();

    let result = [...DEFAULT_OOX_PAYMENT_TOKENS];

    if (config?.onxToken && !result.some((t) => t.identifier === config.onxToken)) {
      result.splice(1, 0, {
        identifier: config.onxToken,
        ticker: config.onxToken.split('-')[0],
        decimals: 18,
      });
    }

    if (config?.paymentTokens && config.paymentTokens.length > 0) {
      const allowed = new Set(config.paymentTokens);
      const filtered = result.filter((t) => allowed.has(t.identifier));
      if (filtered.length > 0) {
        result = filtered;
      }
    }

    cachedTokens = result;
    return result;
  } catch {
    return DEFAULT_OOX_PAYMENT_TOKENS;
  }
}

export function normalizePriceInput(price: string): string {
  return price.trim().replace(',', '.');
}

export type ListingMode = 'fixed' | 'auction';

export interface SellListingOptions {
  mode: ListingMode;
  /** Optional Buy Now price (in human units, e.g. "5.5"). Empty/undefined = auction without buy-now (maxBid = 0n). */
  buyNowPrice?: string;
  /** Optional minimum bid increment (in human units, e.g. "0.1"). Empty/undefined = 0n. */
  minBidDiff?: string;
  /** Auction deadline in unix seconds. Required for auctions; defaults to 30 days for fixed price. */
  deadline?: number;
  /** Optional scheduled start time in unix seconds. Undefined = starts immediately. */
  startTime?: number;
}

export {
  OOXClient,
  NETWORKS,
  EGLD,
  GAS,
  MAX_NFTS_PER_LISTING_TX,
  OOXApiError,
  OOXPurchaseError,
  parseAmount,
  formatAmount,
  deadlineFromDays,
  type OOXNetwork,
  type ListParams,
  type BulkListItem,
  type ListedNft,
  type Listing,
};
