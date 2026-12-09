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

export type FolderLabelColorId = 'orange' | 'blue' | 'emerald' | 'purple' | 'rose' | 'yellow' | 'sky' | 'white';

export const FOLDER_LABEL_COLORS: {
  id: FolderLabelColorId;
  label: string;
  badgeClass: string;
  swatchClass: string;
  checkClass: string;
  borderClass: string;
}[] = [
  {
    id: 'orange',
    label: 'Orange',
    badgeClass: 'bg-orange-500 text-white',
    swatchClass: 'bg-orange-500',
    checkClass: 'text-white',
    borderClass: 'border-orange-500/40 dark:border-orange-500/35 ring-1 ring-orange-500/15 hover:border-orange-500/70',
  },
  {
    id: 'blue',
    label: 'Blue',
    badgeClass: 'bg-blue-500 text-white',
    swatchClass: 'bg-blue-500',
    checkClass: 'text-white',
    borderClass: 'border-blue-500/40 dark:border-blue-500/35 ring-1 ring-blue-500/15 hover:border-blue-500/70',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    badgeClass: 'bg-emerald-500 text-white',
    swatchClass: 'bg-emerald-500',
    checkClass: 'text-white',
    borderClass: 'border-emerald-500/40 dark:border-emerald-500/35 ring-1 ring-emerald-500/15 hover:border-emerald-500/70',
  },
  {
    id: 'purple',
    label: 'Purple',
    badgeClass: 'bg-purple-500 text-white',
    swatchClass: 'bg-purple-500',
    checkClass: 'text-white',
    borderClass: 'border-purple-500/40 dark:border-purple-500/35 ring-1 ring-purple-500/15 hover:border-purple-500/70',
  },
  {
    id: 'rose',
    label: 'Rose',
    badgeClass: 'bg-rose-500 text-white',
    swatchClass: 'bg-rose-500',
    checkClass: 'text-white',
    borderClass: 'border-rose-500/40 dark:border-rose-500/35 ring-1 ring-rose-500/15 hover:border-rose-500/70',
  },
  {
    id: 'yellow',
    label: 'Yellow',
    badgeClass: 'bg-yellow-400 text-gray-900',
    swatchClass: 'bg-yellow-400',
    checkClass: 'text-gray-900',
    borderClass: 'border-yellow-400/50 dark:border-yellow-400/40 ring-1 ring-yellow-400/20 hover:border-yellow-400/80',
  },
  {
    id: 'sky',
    label: 'Light Blue',
    badgeClass: 'bg-sky-400 text-gray-900',
    swatchClass: 'bg-sky-400',
    checkClass: 'text-gray-900',
    borderClass: 'border-sky-400/50 dark:border-sky-400/40 ring-1 ring-sky-400/20 hover:border-sky-400/80',
  },
  {
    id: 'white',
    label: 'White',
    badgeClass: 'bg-white text-gray-900',
    swatchClass: 'bg-white border border-gray-300 dark:border-white/30',
    checkClass: 'text-gray-900',
    borderClass: 'border-gray-300 dark:border-white/45 ring-1 ring-gray-300/40 dark:ring-white/20 hover:border-gray-400 dark:hover:border-white/75',
  },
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
