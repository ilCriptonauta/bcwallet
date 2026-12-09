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

export type FolderLabelColorId = 'orange' | 'blue' | 'emerald' | 'purple' | 'rose';

export const FOLDER_LABEL_COLORS: {
  id: FolderLabelColorId;
  label: string;
  badgeClass: string;
  swatchClass: string;
}[] = [
  { id: 'orange', label: 'Orange', badgeClass: 'bg-orange-500 text-white', swatchClass: 'bg-orange-500' },
  { id: 'blue', label: 'Blue', badgeClass: 'bg-blue-500 text-white', swatchClass: 'bg-blue-500' },
  { id: 'emerald', label: 'Emerald', badgeClass: 'bg-emerald-500 text-white', swatchClass: 'bg-emerald-500' },
  { id: 'purple', label: 'Purple', badgeClass: 'bg-purple-500 text-white', swatchClass: 'bg-purple-500' },
  { id: 'rose', label: 'Rose', badgeClass: 'bg-rose-500 text-white', swatchClass: 'bg-rose-500' },
];

export interface UserFolder {
  id: number | string;
  name: string;
  description?: string;
  itemCount: number;
  previewImages: string[];
  labelColor?: FolderLabelColorId;
}

export interface TabSystemProps {
  isFullVersion: boolean;
}
