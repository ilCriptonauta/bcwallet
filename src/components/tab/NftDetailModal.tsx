'use client';

import React, { memo } from 'react';
import {
  DollarSign,
  Download,
  Flame,
  Folder,
  RotateCcw,
  Send,
  Share2,
  Tag,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { NftMedia } from '../NftMedia';
import { NftActivityHistory } from './NftActivityHistory';
import { GlassCard } from '@/components/liquid-glass';
import { useOoxSingleRarity } from '@/hooks/useOoxRarity';
import type { SelectedItem } from './types';
import type { NormalizedNft } from '@/helpers';
import type { OoxListedItem } from '@/hooks/useOoxListings';

interface NftDetailModalProps {
  selectedItem: SelectedItem | null;
  itemFloorPrice: string | null;
  onClose: () => void;
  onDownload: (e: React.MouseEvent, imageUrl: string, name: string) => void;
  onOpenBurn: (e: React.MouseEvent, nft: NormalizedNft) => void;
  onOpenSend: (e: React.MouseEvent, nft: NormalizedNft) => void;
  onOpenSell: (e: React.MouseEvent, nft: NormalizedNft) => void;
  onWithdrawListing: (listing: OoxListedItem) => void;
  onOpenChangePrice: (listing: OoxListedItem) => void;
}

export const NftDetailModal: React.FC<NftDetailModalProps> = memo(({
  selectedItem,
  itemFloorPrice,
  onClose,
  onDownload,
  onOpenBurn,
  onOpenSend,
  onOpenSell,
  onWithdrawListing,
  onOpenChangePrice,
}) => {
  const { rarity: openRarity } = useOoxSingleRarity(
    selectedItem?.type !== 'SFT' ? selectedItem?.identifier : undefined
  );

  if (!selectedItem) return null;

  const toNormalized = (): NormalizedNft => ({
    identifier: selectedItem.identifier!,
    name: selectedItem.name!,
    collection: selectedItem.collection!,
    collectionName: selectedItem.collection!,
    imageUrl: selectedItem.imageUrl,
    originalImageUrl: selectedItem.originalImageUrl || null,
    thumbnailUrl: selectedItem.thumbnailUrl || null,
    type: selectedItem.type!,
    balance: selectedItem.balance,
  });

  return (
    <div className="fixed inset-0 z-[300] flex items-end md:items-center justify-center p-0 md:p-10 animate-in fade-in duration-400 overscroll-contain" style={{ touchAction: 'none' }}>
      <div className="absolute inset-0 bg-black/75 md:bg-black/80 backdrop-blur-md md:backdrop-blur-2xl" onClick={onClose}></div>

      <GlassCard blur={14} tint={0.86} className="relative w-full max-w-5xl rounded-t-3xl md:rounded-3xl overflow-hidden animate-in slide-in-from-bottom-full md:zoom-in-95 md:slide-in-from-bottom-10 duration-500 flex flex-col md:flex-row h-[100dvh] md:h-[75vh] max-h-[100dvh]" style={{ touchAction: 'auto' }}>
        {/* Mobile Drag Indicator */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-gray-300 dark:bg-white/20 rounded-full md:hidden z-50 pointer-events-none"></div>

        {/* Close Button Mobile */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-50 w-10 h-10 inline-flex items-center justify-center bg-black/50 backdrop-blur-xl rounded-full text-white hover:bg-orange-500 transition-all md:hidden active:scale-95"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Side: Large Image Preview */}
        <div className="w-full md:w-[45%] shrink-0 h-[45%] sm:h-[50%] md:h-full relative group bg-white dark:bg-[#080808] flex items-center justify-center p-0 md:p-8">
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent z-10 opacity-0 group-hover:opacity-100 transition-all duration-500" />
          <div className="relative z-0 w-full h-full flex items-center justify-center">
            <NftMedia
              src={selectedItem.originalImageUrl || selectedItem.imageUrl}
              alt={selectedItem.name || ''}
              mimeType={selectedItem.mimeType}
              thumbnailFallback={selectedItem.thumbnailUrl || undefined}
              className="max-w-full max-h-full w-auto h-auto object-contain xl:object-cover rounded-xl md:rounded-3xl drop-shadow-2xl transition-transform duration-700 group-hover:scale-105"
            />
          </div>
          <div className="absolute bottom-10 left-10 right-10 z-20 hidden md:block opacity-0 group-hover:opacity-100 transition-all translate-y-4 group-hover:translate-y-0 duration-500">
            <h2 className="text-2xl font-black text-white drop-shadow-2xl">{selectedItem.name}</h2>
            <p className="text-orange-500 font-bold uppercase tracking-[0.3em] text-[10px] mt-2 drop-shadow-lg">{selectedItem.collection}</p>
          </div>
        </div>

        {/* Right Side: Details & Actions */}
        <div className="w-full md:w-[55%] flex-1 md:h-full flex flex-col bg-white dark:bg-[#121212] overflow-hidden">
          {/* Fixed Header */}
          <div className="shrink-0 p-6 pb-2 md:p-10 md:pb-4 space-y-6 md:space-y-8 bg-white dark:bg-[#121212] z-10 border-b border-gray-100 dark:border-white/5">
            <div className="flex items-start justify-between">
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-3 flex-wrap">
                  <h1 className="text-[23px] md:text-[29px] font-black text-gray-900 dark:text-white leading-tight">
                    {selectedItem.name}
                  </h1>
                  <span className="px-3 py-1 bg-orange-500/10 border border-orange-500/20 text-orange-500 rounded-full text-[9px] font-black uppercase tracking-[0.2em] shadow-sm shrink-0">
                    {selectedItem.type || 'NFT'}
                  </span>
                  {selectedItem.type === 'SFT' && parseInt(selectedItem.balance || '1', 10) > 1 && (
                    <span className="px-2.5 py-1 bg-orange-500 text-white rounded-full text-[9px] font-black uppercase tracking-widest shadow-sm shrink-0">
                      {selectedItem.balance} Assets
                    </span>
                  )}
                  {selectedItem.collection === 'BCNPASS-40e72d' && (
                    <span className="px-3 py-1 bg-blue-500/10 border border-blue-500/20 text-blue-500 rounded-full text-[9px] font-black uppercase tracking-[0.2em] shadow-sm shrink-0">
                      Premium
                    </span>
                  )}
                </div>
                {openRarity && (
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/25 text-amber-500 text-[10px] font-black uppercase tracking-wider w-fit">
                    <Trophy className="w-3 h-3 shrink-0" />
                    <span>OpenRarity #{openRarity.rank}</span>
                  </div>
                )}
                <div
                  className="flex items-center gap-2 cursor-pointer group/id"
                  onClick={() => {
                    navigator.clipboard.writeText(selectedItem.identifier || '');
                    alert('Identifier copied!');
                  }}
                >
                  <p className="text-[10px] text-gray-400 font-bold group-hover/id:text-orange-500 transition-colors">
                    ID: {selectedItem.identifier?.slice(0, 16)}...
                  </p>
                  <Share2 className="w-3 h-3 text-gray-400" />
                </div>
              </div>
              <button
                onClick={onClose}
                className="w-10 h-10 rounded-full items-center justify-center bg-gray-100/80 dark:bg-white/5 text-gray-400 hover:text-orange-500 hover:bg-orange-500/10 transition-all active:scale-95 hidden md:inline-flex shrink-0"
              >
                <X className="w-6 h-6" />
              </button>
            </div>
          </div>

          {/* Scrollable Content */}
          <div className="flex-1 overflow-y-auto scrollbar-hide p-6 md:p-10 pt-4 md:pt-6 space-y-8 md:space-y-10">
            <div className="grid grid-cols-2 gap-3">
              <div className="px-4 py-3 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 group hover:border-orange-500/30 transition-all relative overflow-hidden">
                <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest mb-0.5 z-10 text-nowrap">Collection</p>
                <p className="text-xs font-black dark:text-white truncate z-10">{selectedItem.collection}</p>
                <Folder className="absolute -right-1.5 -bottom-1.5 w-8 h-8 text-gray-400/10 group-hover:text-orange-500/10 transition-colors" />
              </div>
              <div className="px-4 py-3 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 group hover:border-orange-500/30 transition-all relative overflow-hidden">
                <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest mb-0.5 z-10 text-nowrap">Floor Price</p>
                <p className="text-xs font-black dark:text-white z-10">{itemFloorPrice ?? '...'}</p>
                <Zap className="absolute -right-1.5 -bottom-1.5 w-8 h-8 text-gray-400/10 group-hover:text-orange-500/10 transition-colors" />
              </div>
            </div>

            {selectedItem.description && (
              <div className="space-y-3">
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Description</h3>
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed font-medium bg-gray-50 dark:bg-white/5 p-4 rounded-2xl border border-gray-100 dark:border-white/10 italic">
                  {selectedItem.description}
                </p>
              </div>
            )}

            {selectedItem.attributes && selectedItem.attributes.length > 0 && (
              <div className="space-y-4">
                <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Traits & Properties</h3>
                <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {selectedItem.attributes.map((attr, idx) => (
                    <div key={idx} className="p-4 rounded-xl bg-white dark:bg-[#1a1a1a] shadow-sm border border-gray-100 dark:border-white/5 hover:border-orange-500/50 hover:shadow-lg hover:shadow-orange-500/5 transition-all text-center">
                      <p className="text-[8px] font-black text-orange-500 uppercase tracking-widest mb-1">{attr.trait_type}</p>
                      <p className="text-[10px] font-black dark:text-white truncate">{attr.value}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedItem.identifier && (
              <NftActivityHistory identifier={selectedItem.identifier} />
            )}

            <div className="flex items-center justify-center gap-8 py-4 border-t border-gray-100 dark:border-white/5">
              <a href={`https://explorer.multiversx.com/nfts/${selectedItem.identifier}`} target="_blank" rel="noopener noreferrer" className="text-[9px] font-black text-gray-400 uppercase tracking-widest hover:text-orange-500 transition-colors flex items-center gap-1.5">
                Explorer <Share2 className="w-3 h-3" />
              </a>
              <a href={`https://oox.art/marketplace/nfts/${selectedItem.identifier}`} target="_blank" rel="noopener noreferrer" className="text-[9px] font-black text-gray-400 uppercase tracking-widest hover:text-orange-500 transition-colors flex items-center gap-1.5">
                OOX Marketplace <DollarSign className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Action Footer */}
          <div className="shrink-0 px-4 py-3 pb-[calc(12px+env(safe-area-bottom))] md:px-6 md:py-4 bg-white dark:bg-[#121212] border-t border-gray-100 dark:border-white/10 flex items-center justify-center gap-2 overflow-visible flex-wrap">
            {selectedItem.ooxListing ? (
              <>
                <button
                  disabled={Boolean(selectedItem.ooxListing.currentWinner)}
                  onClick={(e) => {
                    e.stopPropagation();
                    const target = selectedItem.ooxListing!;
                    onClose();
                    onWithdrawListing(target);
                  }}
                  className="group relative flex-[1_0_auto] min-w-[90px] h-[44px] bg-red-500/10 dark:bg-red-500/15 text-red-500 rounded-xl font-black text-[11px] flex items-center justify-center gap-1.5 hover:bg-red-500 hover:text-white active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Withdraw</span>
                </button>

                <button
                  onClick={(e) => onDownload(e, selectedItem.imageUrl, selectedItem.name || 'nft')}
                  className="group relative flex-[1_0_auto] min-w-[70px] h-[44px] bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 rounded-xl font-black text-[11px] flex items-center justify-center gap-1.5 hover:bg-gray-700 hover:text-white dark:hover:bg-white/20 active:scale-95 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden md:inline">Save</span>
                </button>

                <button
                  disabled={Boolean(selectedItem.ooxListing.currentWinner)}
                  onClick={(e) => {
                    e.stopPropagation();
                    const target = selectedItem.ooxListing!;
                    onClose();
                    setTimeout(() => onOpenChangePrice(target), 100);
                  }}
                  className="group relative flex-[1_0_auto] min-w-[110px] h-[44px] bg-orange-500/10 dark:bg-orange-500/15 text-orange-500 rounded-xl font-black text-[11px] flex items-center justify-center gap-1.5 hover:bg-orange-500 hover:text-white active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Tag className="w-4 h-4" />
                  <span>Change Price</span>
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={(e) => {
                    const nft = toNormalized();
                    onClose();
                    setTimeout(() => onOpenBurn(e, nft), 100);
                  }}
                  className="group relative flex-[1_0_auto] min-w-[70px] h-[44px] bg-red-500/10 dark:bg-red-500/15 text-red-500 rounded-xl font-black text-[11px] flex items-center justify-center gap-1.5 hover:bg-red-500 hover:text-white active:scale-95 transition-all"
                >
                  <Flame className="w-4 h-4" />
                  <span className="hidden md:inline">Burn</span>
                </button>

                <button
                  onClick={(e) => onDownload(e, selectedItem.imageUrl, selectedItem.name || 'nft')}
                  className="group relative flex-[1_0_auto] min-w-[70px] h-[44px] bg-gray-100 dark:bg-white/10 text-gray-600 dark:text-gray-300 rounded-xl font-black text-[11px] flex items-center justify-center gap-1.5 hover:bg-gray-700 hover:text-white dark:hover:bg-white/20 active:scale-95 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span className="hidden md:inline">Save</span>
                </button>

                <button
                  onClick={(e) => {
                    const nft = toNormalized();
                    onClose();
                    setTimeout(() => onOpenSend(e, nft), 100);
                  }}
                  className="group relative flex-[1_0_auto] min-w-[70px] h-[44px] bg-blue-500/10 dark:bg-blue-500/15 text-blue-500 rounded-xl font-black text-[11px] flex items-center justify-center gap-1.5 hover:bg-blue-500 hover:text-white active:scale-95 transition-all"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden md:inline">Send</span>
                </button>

                <button
                  onClick={(e) => {
                    const nft = toNormalized();
                    onClose();
                    setTimeout(() => onOpenSell(e, nft), 100);
                  }}
                  className="group relative flex-[1_0_auto] min-w-[70px] h-[44px] bg-orange-500/10 dark:bg-orange-500/15 text-orange-500 rounded-xl font-black text-[11px] flex items-center justify-center gap-1.5 hover:bg-orange-500 hover:text-white active:scale-95 transition-all"
                >
                  <DollarSign className="w-4 h-4" />
                  <span className="hidden md:inline">List</span>
                </button>
              </>
            )}
          </div>
        </div>
      </GlassCard>
    </div>
  );
});

NftDetailModal.displayName = 'NftDetailModal';
