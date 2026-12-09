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

export function normalizePriceInput(price: string): string {
  return price.trim().replace(',', '.');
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
};
