import { NETWORKS, DEFAULT_OOX_PAYMENT_TOKENS, type OOXPaymentToken } from '@/lib/oox';
import type { OoxListedItem } from '@/hooks/useOoxListings';

export type ViewMode = 'Collectibles' | 'Management';
export type TabId = 'Overview' | 'SFTs' | 'Collections' | string;

export const OOX_CONTRACT_ADDRESS = NETWORKS.mainnet.marketplaceContract;

export const OOX_PAYMENT_TOKENS: OOXPaymentToken[] = DEFAULT_OOX_PAYMENT_TOKENS;

export interface SelectedItem {
  id: number;
  tab: string;
  imageUrl: string;
  originalImageUrl?: string | null;
  thumbnailUrl?: string | null;
  mimeType?: string;
  identifier?: string;
  collection?: string;
  name?: string;
  attributes?: { trait_type: string; value: string }[];
  description?: string;
  tags?: string[];
  floorPrice?: string;
  type?: 'NFT' | 'SFT' | 'MetaESDT';
  balance?: string;
  ooxListing?: OoxListedItem;
}

export interface UserFolder {
  id: number | string;
  name: string;
  description?: string;
  itemCount: number;
  previewImages: string[];
}

export interface TabSystemProps {
  isFullVersion: boolean;
}
