'use client';

import React, { memo } from 'react';
import { Filter, X, RotateCcw, ArrowUpDown, Layers } from 'lucide-react';
import { GlassCard, GlassTabs } from '@/components/liquid-glass';

export type AssetTypeFilter = 'ALL' | 'NFT' | 'SFT';
export type SortOption = 'DEFAULT' | 'AZ' | 'COUNT' | 'FLOOR' | 'RAREST';

interface CollectionOption {
  id: string;
  name: string;
  count: number;
}

interface MobileFilterSheetProps {
  isOpen: boolean;
  onClose: () => void;
  filterType: AssetTypeFilter;
  setFilterType: (value: AssetTypeFilter) => void;
  sortBy: SortOption;
  setSortBy: (value: SortOption) => void;
  selectedCollectionFilter: string | null;
  setSelectedCollectionFilter: (value: string | null) => void;
  availableCollections: CollectionOption[];
  onReset: () => void;
}

const SORT_OPTIONS: { value: SortOption; label: string }[] = [
  { value: 'DEFAULT', label: 'Default' },
  { value: 'AZ', label: 'A → Z' },
  { value: 'COUNT', label: 'Most Owned' },
  { value: 'FLOOR', label: 'Highest Floor' },
  { value: 'RAREST', label: 'Rarest' },
];

export const MobileFilterSheet: React.FC<MobileFilterSheetProps> = memo(({
  isOpen,
  onClose,
  filterType,
  setFilterType,
  sortBy,
  setSortBy,
  selectedCollectionFilter,
  setSelectedCollectionFilter,
  availableCollections,
  onReset,
}) => {
  if (!isOpen) return null;

  const activeCount =
    (filterType !== 'ALL' ? 1 : 0) +
    (sortBy !== 'DEFAULT' ? 1 : 0) +
    (selectedCollectionFilter ? 1 : 0);

  return (
    <div
      className="fixed inset-0 z-[260] flex items-end justify-center md:hidden animate-in fade-in duration-200 overscroll-contain"
      style={{ touchAction: 'none' }}
    >
      <div className="absolute inset-0 bg-black/70 backdrop-blur-xl" onClick={onClose} />

      <GlassCard
        blur={14}
        tint={0.86}
        className="relative w-full max-w-lg rounded-t-3xl max-h-[85dvh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-full duration-300"
      >
        {/* Drag Indicator */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-gray-300/70 dark:bg-white/20 rounded-full z-20 pointer-events-none" />

        {/* Header */}
        <div className="shrink-0 flex items-center justify-between px-6 pt-7 pb-4 border-b border-gray-200/70 dark:border-white/10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-orange-500/10 border border-orange-500/20 flex items-center justify-center">
              <Filter className="w-4 h-4 text-orange-500" />
            </div>
            <div>
              <h3 className="text-base font-black text-gray-900 dark:text-white leading-tight">
                Filters &amp; Sort
              </h3>
              <p className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
                {activeCount > 0 ? `${activeCount} active` : 'All collectibles'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {activeCount > 0 && (
              <button
                type="button"
                onClick={onReset}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-500/10 text-red-500 text-[10px] font-black uppercase tracking-wider active:scale-95 transition-all"
              >
                <RotateCcw className="w-3 h-3" />
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-10 h-10 rounded-full inline-flex items-center justify-center bg-gray-100/80 dark:bg-white/5 hover:bg-gray-200/80 dark:hover:bg-white/10 text-gray-400 active:scale-95 transition-all shrink-0"
              aria-label="Close filters"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain scrollbar-hide px-6 py-5 space-y-6"
          style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
        >
          {/* Asset Type */}
          <div className="space-y-2.5">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
              <Filter className="w-3 h-3 text-orange-500" />
              Asset Type
            </label>
            <GlassTabs<AssetTypeFilter>
              aria-label="Filter asset type"
              value={filterType}
              onValueChange={setFilterType}
              size="md"
              highlightClassName="bg-orange-500 shadow-md shadow-orange-500/25"
              className="w-full grid grid-cols-3 bg-gray-100/90 dark:bg-white/[0.06] border border-gray-200/90 dark:border-white/10"
              options={[
                {
                  value: 'ALL',
                  label: (
                    <span className={`font-black text-xs ${filterType === 'ALL' ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                      All Types
                    </span>
                  ),
                },
                {
                  value: 'NFT',
                  label: (
                    <span className={`font-black text-xs ${filterType === 'NFT' ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                      NFTs
                    </span>
                  ),
                },
                {
                  value: 'SFT',
                  label: (
                    <span className={`font-black text-xs ${filterType === 'SFT' ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>
                      SFTs
                    </span>
                  ),
                },
              ]}
            />
          </div>

          {/* Sort By */}
          <div className="space-y-2.5">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
              <ArrowUpDown className="w-3 h-3 text-orange-500" />
              Sort By
            </label>
            <div className="grid grid-cols-2 gap-2">
              {SORT_OPTIONS.map((opt) => {
                const active = sortBy === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSortBy(opt.value)}
                    className={`py-3 px-3 rounded-2xl text-xs font-black transition-all border active:scale-95 ${
                      active
                        ? 'bg-orange-500 border-orange-500 text-white shadow-md shadow-orange-500/20'
                        : 'bg-gray-100/90 dark:bg-white/5 border-gray-200/80 dark:border-white/10 text-gray-700 dark:text-gray-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Collections */}
          {availableCollections.length > 0 && (
            <div className="space-y-2.5">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-500 dark:text-gray-400 flex items-center gap-1.5">
                <Layers className="w-3 h-3 text-orange-500" />
                Collection
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCollectionFilter(null)}
                  className={`px-3.5 py-2 rounded-full font-black text-[11px] uppercase tracking-wider transition-all border active:scale-95 ${
                    selectedCollectionFilter === null
                      ? 'bg-gray-900 border-gray-900 text-white dark:bg-white dark:border-white dark:text-black shadow-sm'
                      : 'bg-gray-100/90 dark:bg-white/5 text-gray-700 dark:text-gray-300 border-gray-200/80 dark:border-white/10'
                  }`}
                >
                  All Collections
                </button>
                {availableCollections.map((col) => {
                  const active = selectedCollectionFilter === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => setSelectedCollectionFilter(active ? null : col.id)}
                      className={`px-3.5 py-2 rounded-full font-black text-[11px] flex items-center gap-1.5 transition-all border active:scale-95 ${
                        active
                          ? 'bg-orange-500 border-orange-500 text-white shadow-sm'
                          : 'bg-gray-100/90 dark:bg-white/5 text-gray-700 dark:text-gray-300 border-gray-200/80 dark:border-white/10'
                      }`}
                    >
                      <span>{col.name}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[9px] font-black leading-none ${
                          active
                            ? 'bg-black/20 text-white'
                            : 'bg-gray-200/80 text-gray-600 dark:bg-white/10 dark:text-gray-300'
                        }`}
                      >
                        {col.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer CTA */}
        <div className="shrink-0 px-6 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] border-t border-gray-200/70 dark:border-white/10">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-yellow-500 text-gray-900 font-black text-sm shadow-xl shadow-orange-500/20 active:scale-95 transition-all"
          >
            Apply Filters
          </button>
        </div>
      </GlassCard>
    </div>
  );
});

MobileFilterSheet.displayName = 'MobileFilterSheet';
