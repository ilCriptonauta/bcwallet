import React, { useEffect, useMemo, useState } from 'react';
import { X, Tag, Gavel, Zap } from 'lucide-react';
import { NftMedia } from '../NftMedia';
import { GlassCard } from '@/components/liquid-glass';
import { formatAmount } from '@/lib/oox';
import type { OoxListedItem } from '@/hooks/useOoxListings';

interface ChangePriceModalProps {
  isOpen: boolean;
  onClose: () => void;
  listing: OoxListedItem | null;
  paymentTokens: { identifier: string; ticker: string; decimals: number }[];
  onConfirm: (params: {
    newPrice: string;
    newBuyNowPrice?: string;
    paymentToken: string;
  }) => void;
}

function parseNumericInput(val: string): number {
  const normalized = val.trim().replace(',', '.');
  if (!normalized) return NaN;
  return Number(normalized);
}

export const ChangePriceModal: React.FC<ChangePriceModalProps> = ({
  isOpen,
  onClose,
  listing,
  paymentTokens,
  onConfirm,
}) => {
  const [newPrice, setNewPrice] = useState('');
  const [newBuyNowPrice, setNewBuyNowPrice] = useState('');
  const [selectedToken, setSelectedToken] = useState('EGLD');

  const isAuction = listing ? listing.priceType !== 'fixed' : false;

  useEffect(() => {
    if (isOpen && listing) {
      const decimals = listing.paymentTokenDecimals ?? 18;
      const baseAtomic = isAuction ? listing.minBid : (listing.price || listing.minBid);
      try {
        setNewPrice(baseAtomic && baseAtomic !== '0' ? formatAmount(baseAtomic, decimals) : '');
      } catch {
        setNewPrice('');
      }

      if (isAuction && listing.maxBid && listing.maxBid !== '0') {
        try {
          setNewBuyNowPrice(formatAmount(listing.maxBid, decimals));
        } catch {
          setNewBuyNowPrice('');
        }
      } else {
        setNewBuyNowPrice('');
      }

      setSelectedToken(listing.paymentToken || 'EGLD');
    }
  }, [isOpen, listing, isAuction]);

  const activeTicker = useMemo(() => {
    const found = paymentTokens.find((t) => t.identifier === selectedToken);
    return found?.ticker ?? selectedToken.split('-')[0];
  }, [paymentTokens, selectedToken]);

  // Include current listing's token in selector even if not in default list
  const tokenOptions = useMemo(() => {
    if (!listing?.paymentToken) return paymentTokens;
    const exists = paymentTokens.some((t) => t.identifier === listing.paymentToken);
    if (exists) return paymentTokens;
    return [
      {
        identifier: listing.paymentToken,
        ticker: listing.paymentToken.split('-')[0],
        decimals: listing.paymentTokenDecimals ?? 18,
      },
      ...paymentTokens,
    ];
  }, [paymentTokens, listing]);

  const validationError = useMemo(() => {
    const baseNum = parseNumericInput(newPrice);
    if (newPrice.trim() && (Number.isNaN(baseNum) || baseNum <= 0)) {
      return isAuction ? 'Starting bid must be greater than 0.' : 'New price must be greater than 0.';
    }
    if (isAuction && newBuyNowPrice.trim()) {
      const buyNowNum = parseNumericInput(newBuyNowPrice);
      if (Number.isNaN(buyNowNum) || buyNowNum <= 0) {
        return 'Buy Now price must be greater than 0.';
      }
      if (!Number.isNaN(baseNum) && buyNowNum <= baseNum) {
        return 'Buy Now price must be higher than the starting bid.';
      }
    }
    return null;
  }, [newPrice, newBuyNowPrice, isAuction]);

  if (!isOpen || !listing) return null;

  const baseNum = parseNumericInput(newPrice);
  const canConfirm = !Number.isNaN(baseNum) && baseNum > 0 && !validationError;

  const handleSubmit = () => {
    if (!canConfirm) return;
    onConfirm({
      newPrice: newPrice.trim(),
      newBuyNowPrice: isAuction ? (newBuyNowPrice.trim() || undefined) : undefined,
      paymentToken: selectedToken,
    });
  };

  return (
    <div className="fixed inset-0 z-[250] flex items-end md:items-center justify-center p-0 md:p-4 animate-in fade-in duration-300 overscroll-contain" style={{ touchAction: 'none' }}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-xl" onClick={onClose}></div>
      <GlassCard blur={14} tint={0.84} className="relative w-full max-w-lg rounded-t-3xl md:rounded-3xl max-h-[90dvh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-full md:zoom-in-95 md:slide-in-from-bottom-0 duration-300">
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-gray-200 dark:bg-white/10 rounded-full md:hidden z-20 pointer-events-none" />
        <div
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-hide p-6 pt-7 pb-[calc(2rem+env(safe-area-inset-bottom))] md:p-8"
          style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
        >

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/10 flex items-center justify-center border border-orange-500/20">
              <Tag className="w-6 h-6 text-orange-500" />
            </div>
            <div>
              <h3 className="text-xl font-black dark:text-white">Change Price</h3>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                OOX Marketplace · Auction #{listing.auctionId}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="w-10 h-10 rounded-full inline-flex items-center justify-center bg-gray-100/80 dark:bg-white/5 hover:bg-gray-200/80 dark:hover:bg-white/10 transition-all active:scale-95 shrink-0">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="flex items-start gap-4 p-5 rounded-3xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 mb-6">
          <NftMedia
            src={listing.imageUrl}
            alt={listing.displayName}
            mimeType={listing.mimeType}
            className="w-20 h-20 rounded-2xl object-cover shadow-lg"
          />
          <div className="flex-1 min-w-0">
            <h4 className="font-black text-gray-900 dark:text-white truncate">{listing.displayName}</h4>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-widest truncate">{listing.collection}</p>
            <div className="flex gap-2 mt-2">
              <span className="px-2.5 py-1 bg-orange-500/10 text-orange-500 rounded-xl text-[10px] font-black uppercase tracking-wider border border-orange-500/20 inline-flex items-center gap-1">
                {isAuction ? <Gavel className="w-3 h-3" /> : <Zap className="w-3 h-3" />}
                {isAuction ? 'Auction' : 'Fixed Price'}
              </span>
              {listing.assetType === 'SFT' && Number(listing.quantity) > 1 && (
                <span className="px-2.5 py-1 bg-gray-200/80 dark:bg-white/10 text-gray-700 dark:text-gray-200 rounded-xl text-[10px] font-black uppercase tracking-wider">
                  x{listing.quantity}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-orange-500/5 border border-orange-500/10 space-y-5 mb-6">
          <div className="space-y-2">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 px-1">
              {isAuction ? 'New Starting Bid' : 'New Listing Price'}
            </label>
            <div className="relative">
              <input
                type="number"
                step="any"
                min="0"
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                placeholder="0.00"
                className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl px-5 py-5 pr-32 text-lg font-black focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all dark:text-white"
              />
              <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                <div className="h-8 w-[1px] bg-gray-200 dark:bg-white/10 mr-1" />
                <select
                  value={selectedToken}
                  onChange={(e) => setSelectedToken(e.target.value)}
                  className="bg-gray-200 dark:bg-zinc-800 border-none rounded-xl text-xs font-black py-2 px-3 focus:ring-0 cursor-pointer dark:text-white hover:bg-orange-500 hover:text-gray-900 transition-colors"
                >
                  {tokenOptions.map((t) => (
                    <option key={t.identifier} value={t.identifier}>{t.ticker}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {isAuction && (
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 px-1">
                New Buy Now Price <span className="text-gray-500 font-bold">(Optional)</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={newBuyNowPrice}
                  onChange={(e) => setNewBuyNowPrice(e.target.value)}
                  placeholder="No limit"
                  className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl px-5 py-4 pr-20 text-sm font-black focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all dark:text-white"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-black text-gray-400 uppercase">
                  {activeTicker}
                </span>
              </div>
            </div>
          )}

          {validationError && (
            <p className="text-[11px] font-bold text-red-500 bg-red-500/10 border border-red-500/20 rounded-xl px-3.5 py-2.5">
              {validationError}
            </p>
          )}
        </div>

        <button
          onClick={handleSubmit}
          disabled={!canConfirm}
          className="w-full py-5 bg-gradient-to-r from-orange-500 to-yellow-500 text-gray-900 font-black rounded-3xl shadow-2xl shadow-orange-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed"
        >
          <span>Update Price</span>
          <Tag className="w-5 h-5" />
        </button>
        <p className="text-[10px] text-gray-500 font-bold text-center mt-6 uppercase tracking-widest">
          Powered by <a href="https://oox.art" target="_blank" rel="noopener noreferrer" className="text-orange-500 hover:underline">oox.art</a>
        </p>
        </div>
      </GlassCard>
    </div>
  );
};
