'use client';

import React, { memo } from 'react';
import { Gavel, RefreshCw, RotateCcw, Settings, Tag, Zap } from 'lucide-react';
import { NftMedia } from '../NftMedia';
import { NftCardSkeleton } from '../NftCardSkeleton';
import { GlassCard } from '@/components/liquid-glass';
import { formatAmount } from '@/lib/oox';
import type { OoxListedItem } from '@/hooks/useOoxListings';
import { useProgressiveRender } from '@/hooks/useProgressiveRender';

interface ListedGridProps {
  listings: OoxListedItem[];
  isLoading: boolean;
  error: string | null;
  searchQuery: string;
  selectedCollectionFilter: string | null;
  isLargeGrid: boolean;
  openListedMenuId: number | null;
  listedMenuRef: React.RefObject<HTMLDivElement | null>;
  onToggleMenu: (auctionId: number | null) => void;
  onRefresh: () => void;
  onSelectListing: (listing: OoxListedItem) => void;
  onChangePrice: (listing: OoxListedItem) => void;
  onWithdraw: (listing: OoxListedItem) => void;
}

export const ListedGrid: React.FC<ListedGridProps> = memo(({
  listings,
  isLoading,
  error,
  searchQuery,
  selectedCollectionFilter,
  isLargeGrid,
  openListedMenuId,
  listedMenuRef,
  onToggleMenu,
  onRefresh,
  onSelectListing,
  onChangePrice,
  onWithdraw,
}) => {
  const searchLower = searchQuery.toLowerCase();
  const filteredListings = listings.filter((item) => {
    const matchesSearch =
      !searchQuery ||
      item.displayName.toLowerCase().includes(searchLower) ||
      item.collection.toLowerCase().includes(searchLower) ||
      item.collectionName.toLowerCase().includes(searchLower) ||
      item.identifier.toLowerCase().includes(searchLower);
    if (!matchesSearch) return false;
    if (selectedCollectionFilter && item.collection !== selectedCollectionFilter) return false;
    return true;
  });

  const { visibleCount, hasMore, sentinelRef } = useProgressiveRender({
    totalCount: filteredListings.length,
    initialCount: 48,
    step: 48,
    resetKey: `${searchQuery}:${selectedCollectionFilter || ''}`,
  });

  if (isLoading && listings.length === 0) {
    return (
      <div className="py-6 space-y-6 animate-in fade-in duration-500">
        <NftCardSkeleton count={8} />
      </div>
    );
  }

  const visibleListings = filteredListings.slice(0, visibleCount);

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-500 text-[11px] font-black uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
            OOX Listed ({filteredListings.length})
          </span>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={isLoading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-black text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:border-orange-500/40 hover:text-orange-500 transition-all disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {error && filteredListings.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <p className="text-sm font-bold text-red-500">{error}</p>
          <button
            type="button"
            onClick={onRefresh}
            className="px-4 py-2 rounded-full bg-orange-500 text-white text-xs font-black hover:bg-orange-600 transition-colors"
          >
            Try Again
          </button>
        </div>
      ) : filteredListings.length === 0 ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center">
            <Tag className="w-6 h-6 text-orange-500" />
          </div>
          <h3 className="text-base font-black text-gray-900 dark:text-white">No active OOX listings</h3>
          <p className="text-xs font-medium text-gray-500 dark:text-gray-400 max-w-sm mx-auto">
            {searchQuery || selectedCollectionFilter
              ? 'No listed NFTs or SFTs match your current filter.'
              : 'Your NFTs and SFTs listed for sale or auction on OOX Marketplace will appear here.'}
          </p>
        </div>
      ) : (
        <>
          <div className={`grid gap-4 md:gap-6 ${isLargeGrid ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'}`}>
            {visibleListings.map((listing) => {
              const isAuction = listing.priceType !== 'fixed';
              const decimals = listing.paymentTokenDecimals ?? 18;
              const ticker = listing.paymentToken.split('-')[0];
              const rawPrice = isAuction
                ? (listing.currentWinner && listing.currentBid && listing.currentBid !== '0' ? listing.currentBid : listing.minBid)
                : (listing.price || listing.minBid);
              let formattedPrice = '0';
              try {
                formattedPrice = formatAmount(rawPrice || '0', decimals);
              } catch {
                formattedPrice = '0';
              }
              const hasBid = Boolean(listing.currentWinner);
              const isMenuOpen = openListedMenuId === listing.auctionId;

              return (
                <div
                  key={`${listing.auctionId}-${listing.identifier}`}
                  onClick={() => onSelectListing(listing)}
                  className={`nft-card group relative flex flex-col cursor-pointer bg-white dark:bg-[#121214] rounded-3xl border border-gray-200/80 dark:border-white/10 shadow-sm hover:shadow-xl hover:border-orange-500/40 transition-all duration-300 ${isMenuOpen ? 'z-40' : 'z-0'}`}
                >
                  {/* Media Container */}
                  <div className="relative aspect-square w-full overflow-hidden rounded-t-3xl bg-gray-100 dark:bg-black/40">
                    <NftMedia
                      src={listing.imageUrl}
                      alt={listing.displayName}
                      mimeType={listing.mimeType}
                      thumbnailFallback={listing.thumbnailUrl}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />

                    {/* Price & Type Badge */}
                    <div className="absolute top-3 left-3 z-10 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 backdrop-blur-md border border-white/15 text-white shadow-lg">
                      {isAuction ? (
                        <Gavel className="w-3 h-3 text-orange-400 shrink-0" />
                      ) : (
                        <Zap className="w-3 h-3 text-orange-400 shrink-0" />
                      )}
                      <span className="text-[10px] font-black tracking-wide">
                        {formattedPrice} {ticker}
                      </span>
                    </div>

                    {/* Quantity Badge for SFTs */}
                    {listing.assetType === 'SFT' && Number(listing.quantity) > 1 && (
                      <div className="absolute bottom-3 right-3 z-10 px-2.5 py-1 rounded-full bg-orange-500 text-white text-[10px] font-black uppercase tracking-wider shadow-lg">
                        {listing.quantity} Assets
                      </div>
                    )}

                    {/* Auction / Bid Status Pill */}
                    {isAuction && (
                      <div className="absolute bottom-3 left-3 z-10 px-2.5 py-0.5 rounded-full bg-orange-500/90 text-gray-900 text-[9px] font-black uppercase tracking-widest shadow">
                        {hasBid ? 'Active Bid' : 'Auction'}
                      </div>
                    )}
                  </div>

                  {/* Footer Info + Lightweight CSS Glass Gear Button */}
                  <div className="p-3.5 md:p-4 flex items-center justify-between gap-2 relative">
                    <div className="min-w-0 flex-1">
                      <h4 className="font-black text-xs md:text-sm text-gray-900 dark:text-white truncate">
                        {listing.displayName}
                      </h4>
                      <p className="text-[10px] font-bold uppercase tracking-wider text-gray-500 dark:text-gray-400 truncate mt-0.5">
                        {listing.collectionName}
                      </p>
                    </div>

                    <div className="relative shrink-0">
                      <button
                        type="button"
                        aria-label={`Manage ${listing.displayName}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleMenu(isMenuOpen ? null : listing.auctionId);
                        }}
                        className={`w-9 h-9 rounded-full inline-flex items-center justify-center backdrop-blur-md border shadow-sm transition-all active:scale-95 ${
                          isMenuOpen
                            ? 'bg-orange-500 text-white border-orange-500 shadow-orange-500/25'
                            : 'bg-gray-100/90 dark:bg-white/10 text-gray-700 dark:text-gray-200 border-gray-200/80 dark:border-white/15 hover:border-orange-500/50 hover:text-orange-500'
                        }`}
                      >
                        <Settings className={`w-4 h-4 transition-transform duration-500 ${isMenuOpen ? 'rotate-180' : 'group-hover:rotate-45'}`} />
                      </button>

                      {isMenuOpen && (
                        <>
                          <div
                            className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm md:hidden animate-in fade-in duration-200"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleMenu(null);
                            }}
                          />
                          <div
                            ref={listedMenuRef}
                            onClick={(e) => e.stopPropagation()}
                            onMouseDown={(e) => e.stopPropagation()}
                            onTouchStart={(e) => e.stopPropagation()}
                            className="fixed md:absolute bottom-0 md:bottom-12 left-0 right-0 md:left-auto md:-right-2 z-[70] w-full md:w-52 animate-in slide-in-from-bottom-full md:slide-in-from-bottom-2 md:zoom-in-95 duration-300"
                          >
                            <GlassCard
                              blur={12}
                              tint={0.82}
                              className="w-full rounded-t-3xl md:rounded-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:p-1.5"
                            >
                              <div className="w-12 h-1.5 bg-gray-300/60 dark:bg-white/20 rounded-full mx-auto mb-5 md:hidden" />

                              <button
                                type="button"
                                disabled={hasBid}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleMenu(null);
                                  onChangePrice(listing);
                                }}
                                className="w-full flex items-center justify-between px-4 py-4 md:px-3 md:py-2.5 rounded-2xl md:rounded-xl text-sm md:text-xs font-bold text-gray-800 dark:text-gray-100 hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <div className="flex items-center gap-3 md:gap-2">
                                  <Tag className="w-5 h-5 md:w-4 md:h-4 text-orange-500" />
                                  <span>Change Price</span>
                                </div>
                                {hasBid && <span className="text-[9px] font-black uppercase text-gray-400">Bid</span>}
                              </button>

                              <button
                                type="button"
                                disabled={hasBid}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleMenu(null);
                                  onWithdraw(listing);
                                }}
                                className="w-full flex items-center justify-between px-4 py-4 md:px-3 md:py-2.5 rounded-2xl md:rounded-xl text-sm md:text-xs font-bold text-red-500 hover:bg-red-500/10 active:scale-95 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                              >
                                <div className="flex items-center gap-3 md:gap-2">
                                  <RotateCcw className="w-5 h-5 md:w-4 md:h-4 text-red-500" />
                                  <span>Withdraw</span>
                                </div>
                                {hasBid && <span className="text-[9px] font-black uppercase text-gray-400">Bid</span>}
                              </button>
                            </GlassCard>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          {hasMore && <div ref={sentinelRef} className="h-8 w-full" aria-hidden="true" />}
        </>
      )}
    </div>
  );
});

ListedGrid.displayName = 'ListedGrid';
