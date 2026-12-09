import React, { useEffect, useMemo, useState } from 'react';
import { X, DollarSign, Zap, Gavel, Clock, Calendar } from 'lucide-react';
import { NftMedia } from '../NftMedia';
import { GlassCard, GlassTabs } from '@/components/liquid-glass';
import type { NormalizedNft } from '@/helpers';
import type { ListingMode, SellListingOptions } from '@/lib/oox';

type DurationPreset = '1d' | '3d' | '7d' | '14d' | '30d' | 'custom';

const DURATION_PRESETS: { value: DurationPreset; label: string; days?: number }[] = [
  { value: '1d', label: '1D', days: 1 },
  { value: '3d', label: '3D', days: 3 },
  { value: '7d', label: '7D', days: 7 },
  { value: '14d', label: '14D', days: 14 },
  { value: '30d', label: '30D', days: 30 },
  { value: 'custom', label: 'Custom' },
];

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function parseNumericInput(val: string): number {
  const normalized = val.trim().replace(',', '.');
  if (!normalized) return NaN;
  return Number(normalized);
}

interface SellModalProps {
  isOpen: boolean;
  onClose: () => void;
  nftToSell: NormalizedNft | null;
  sellPrice: string;
  setSellPrice: (value: string) => void;
  sellQuantity: string;
  setSellQuantity: (value: string) => void;
  selectedPaymentToken: string;
  setSelectedPaymentToken: (value: string) => void;
  onSell: (options: SellListingOptions) => void;
  paymentTokens: { identifier: string; ticker: string; decimals: number }[];
}

export const SellModal: React.FC<SellModalProps> = ({
  isOpen,
  onClose,
  nftToSell,
  sellPrice,
  setSellPrice,
  sellQuantity,
  setSellQuantity,
  selectedPaymentToken,
  setSelectedPaymentToken,
  onSell,
  paymentTokens,
}) => {
  const [mode, setMode] = useState<ListingMode>('fixed');
  const [buyNowPrice, setBuyNowPrice] = useState('');
  const [minBidDiff, setMinBidDiff] = useState('');
  const [durationPreset, setDurationPreset] = useState<DurationPreset>('7d');
  const [customDeadline, setCustomDeadline] = useState('');
  const [scheduleStart, setScheduleStart] = useState(false);
  const [startDateTime, setStartDateTime] = useState('');

  useEffect(() => {
    if (isOpen) {
      setMode('fixed');
      setBuyNowPrice('');
      setMinBidDiff('');
      setDurationPreset('7d');
      const defaultEnd = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      setCustomDeadline(toLocalDateTimeInput(defaultEnd));
      setScheduleStart(false);
      const defaultStart = new Date(Date.now() + 60 * 60 * 1000);
      setStartDateTime(toLocalDateTimeInput(defaultStart));
    }
  }, [isOpen, nftToSell?.identifier]);

  const activeTicker = useMemo(() => {
    const found = paymentTokens.find((t) => t.identifier === selectedPaymentToken);
    return found?.ticker ?? selectedPaymentToken.split('-')[0];
  }, [paymentTokens, selectedPaymentToken]);

  const validationError = useMemo(() => {
    const basePrice = parseNumericInput(sellPrice);
    if (sellPrice.trim() && (Number.isNaN(basePrice) || basePrice <= 0)) {
      return mode === 'auction'
        ? 'Starting bid must be greater than 0.'
        : 'Listing price must be greater than 0.';
    }

    if (mode !== 'auction') return null;

    if (buyNowPrice.trim()) {
      const buyNowNum = parseNumericInput(buyNowPrice);
      if (Number.isNaN(buyNowNum) || buyNowNum <= 0) {
        return 'Buy Now price must be greater than 0.';
      }
      if (!Number.isNaN(basePrice) && buyNowNum <= basePrice) {
        return 'Buy Now price must be higher than the starting bid.';
      }
    }

    if (minBidDiff.trim()) {
      const diffNum = parseNumericInput(minBidDiff);
      if (Number.isNaN(diffNum) || diffNum < 0) {
        return 'Min bid increment must be 0 or greater.';
      }
    }

    const nowMs = Date.now();
    let startMs = nowMs;
    if (scheduleStart) {
      const parsedStart = new Date(startDateTime).getTime();
      if (!startDateTime || Number.isNaN(parsedStart) || parsedStart <= nowMs) {
        return 'Scheduled start time must be in the future.';
      }
      startMs = parsedStart;
    }

    if (durationPreset === 'custom') {
      const parsedEnd = new Date(customDeadline).getTime();
      if (!customDeadline || Number.isNaN(parsedEnd) || parsedEnd <= nowMs) {
        return 'Auction end time must be in the future.';
      }
      if (parsedEnd <= startMs) {
        return 'Auction end time must be after the start time.';
      }
    }

    return null;
  }, [mode, sellPrice, buyNowPrice, minBidDiff, scheduleStart, startDateTime, durationPreset, customDeadline]);

  if (!isOpen || !nftToSell) return null;

  const q = parseInt(sellQuantity, 10) || 1;
  const b = parseInt(nftToSell.balance || '1', 10);
  const basePrice = parseNumericInput(sellPrice);
  const canList = !Number.isNaN(basePrice) && basePrice > 0 && q >= 1 && q <= b && !validationError;

  const handleSubmit = () => {
    if (!canList) return;

    if (mode === 'fixed') {
      onSell({ mode: 'fixed' });
      return;
    }

    const nowSec = Math.floor(Date.now() / 1000);
    const startSec = scheduleStart ? Math.floor(new Date(startDateTime).getTime() / 1000) : undefined;
    const baseSec = startSec ?? nowSec;

    let deadlineSec: number;
    if (durationPreset === 'custom') {
      deadlineSec = Math.floor(new Date(customDeadline).getTime() / 1000);
    } else {
      const preset = DURATION_PRESETS.find((p) => p.value === durationPreset);
      const days = preset?.days ?? 7;
      deadlineSec = baseSec + days * 24 * 60 * 60;
    }

    onSell({
      mode: 'auction',
      buyNowPrice: buyNowPrice.trim() || undefined,
      minBidDiff: minBidDiff.trim() || undefined,
      deadline: deadlineSec,
      startTime: startSec,
    });
  };

  return (
    <div className="fixed inset-0 z-[250] flex items-end md:items-center justify-center p-0 md:p-4 animate-in fade-in duration-300 overscroll-contain" style={{ touchAction: 'none' }}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-xl" onClick={onClose}></div>
      <GlassCard blur={14} tint={0.84} className="relative w-full max-w-lg rounded-t-3xl md:rounded-3xl max-h-[90dvh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-full md:zoom-in-95 md:slide-in-from-bottom-0 duration-300">
        {/* Mobile Drag Indicator */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-gray-200 dark:bg-white/10 rounded-full md:hidden z-20 pointer-events-none" />
        <div
          className="flex-1 min-h-0 overflow-y-auto overscroll-contain scrollbar-hide p-6 pt-7 pb-[calc(2rem+env(safe-area-inset-bottom))] md:p-8"
          style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
        >
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/10 flex items-center justify-center border border-orange-500/20">
              {mode === 'auction' ? (
                <Gavel className="w-6 h-6 text-orange-500" />
              ) : (
                <DollarSign className="w-6 h-6 text-orange-500" />
              )}
            </div>
            <div>
              <h3 className="text-xl font-black dark:text-white">
                {mode === 'auction' ? 'Start Auction' : 'List for Sale'}
              </h3>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">
                {mode === 'auction' ? 'OOX Marketplace Timed Auction' : 'OOX Marketplace Instant Listing'}
              </p>
            </div>
          </div>
          <button onClick={onClose} className="w-10 h-10 rounded-full inline-flex items-center justify-center bg-gray-100/80 dark:bg-white/5 hover:bg-gray-200/80 dark:hover:bg-white/10 transition-all active:scale-95 shrink-0">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="flex items-start gap-4 p-5 rounded-3xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 mb-5">
          <NftMedia
            src={nftToSell.imageUrl || `https://picsum.photos/seed/${nftToSell.identifier}/200/200`}
            alt={nftToSell.name}
            mimeType={nftToSell.mimeType}
            className="w-20 h-20 rounded-2xl object-cover shadow-lg"
          />
          <div className="flex-1 min-w-0">
            <h4 className="font-black text-gray-900 dark:text-white truncate">{nftToSell.name}</h4>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-widest truncate">{nftToSell.collection}</p>
            <div className="flex gap-2 mt-2">
              <span className="px-2.5 py-1 bg-orange-500/10 text-orange-500 rounded-xl text-[10px] font-black uppercase tracking-wider border border-orange-500/20">Verified Collection</span>
            </div>
          </div>
        </div>

        {/* Listing Mode Switcher: Fixed Price / Auction */}
        <div className="mb-5 flex justify-center">
          <GlassTabs<ListingMode>
            aria-label="Listing mode"
            value={mode}
            onValueChange={setMode}
            size="md"
            highlightClassName="bg-orange-500 text-gray-900 shadow-lg shadow-orange-500/25"
            className="w-full grid grid-cols-2"
            options={[
              {
                value: 'fixed',
                label: 'Fixed Price',
                icon: <Zap className="w-3.5 h-3.5" />,
              },
              {
                value: 'auction',
                label: 'Auction',
                icon: <Gavel className="w-3.5 h-3.5" />,
              },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 mb-6">
          <div className="p-6 rounded-3xl bg-orange-500/5 border border-orange-500/10 relative overflow-hidden group">
            <div className="absolute -right-8 -top-8 w-24 h-24 bg-orange-500/5 rounded-full blur-2xl group-hover:bg-orange-500/10 transition-colors" />

            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/20">
                  {mode === 'auction' ? (
                    <Gavel className="w-5 h-5 text-gray-900" />
                  ) : (
                    <Zap className="w-5 h-5 text-gray-900 fill-current" />
                  )}
                </div>
                <div>
                  <span className="block text-sm font-black dark:text-white">
                    {mode === 'auction' ? 'AUCTION' : 'SELL'}
                  </span>
                  <span className="block text-[10px] text-orange-500 font-bold uppercase tracking-widest">
                    {mode === 'auction' ? 'Timed Auction Listing' : 'Fixed Price Listing'}
                  </span>
                </div>
              </div>
              <div className="px-3 py-1 bg-green-500/10 border border-green-500/20 rounded-full flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse" />
                <span className="text-[10px] text-green-500 font-black uppercase tracking-widest">OOX</span>
              </div>
            </div>

            <div className="space-y-5">
              {/* Primary Price / Starting Bid + Token Selector */}
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 px-1">
                  {mode === 'auction' ? 'Starting Bid (Min Bid)' : 'Set Listing Price'}
                </label>
                <div className="relative group/input">
                  <input
                    type="number"
                    step="any"
                    min="0"
                    value={sellPrice}
                    onChange={(e) => setSellPrice(e.target.value)}
                    placeholder="0.00"
                    className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl px-5 py-5 pr-32 text-lg font-black focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all dark:text-white"
                  />
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
                    <div className="h-8 w-[1px] bg-gray-200 dark:bg-white/10 mr-1" />
                    <select
                      value={selectedPaymentToken}
                      onChange={(e) => setSelectedPaymentToken(e.target.value)}
                      className="bg-gray-200 dark:bg-zinc-800 border-none rounded-xl text-xs font-black py-2 px-3 focus:ring-0 cursor-pointer dark:text-white hover:bg-orange-500 hover:text-gray-900 transition-colors"
                    >
                      {paymentTokens.map((t) => (
                        <option key={t.identifier} value={t.identifier}>{t.ticker}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <p className="text-[9px] text-gray-500 font-bold uppercase tracking-widest px-1">Choose your preferred token</p>
              </div>

              {/* Auction-only Fields */}
              {mode === 'auction' && (
                <div className="space-y-5 animate-in fade-in slide-in-from-top-2 duration-300">
                  {/* Buy Now Price & Min Bid Increment */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 px-1">
                        Buy Now <span className="text-gray-500 font-bold">(Optional)</span>
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={buyNowPrice}
                          onChange={(e) => setBuyNowPrice(e.target.value)}
                          placeholder="No limit"
                          className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl px-4 py-3.5 pr-16 text-sm font-black focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all dark:text-white"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-black text-gray-400 uppercase">
                          {activeTicker}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-[10px] font-black uppercase tracking-[0.15em] text-gray-400 px-1">
                        Min Bid Step <span className="text-gray-500 font-bold">(Optional)</span>
                      </label>
                      <div className="relative">
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={minBidDiff}
                          onChange={(e) => setMinBidDiff(e.target.value)}
                          placeholder="0.00"
                          className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl px-4 py-3.5 pr-16 text-sm font-black focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all dark:text-white"
                        />
                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-black text-gray-400 uppercase">
                          {activeTicker}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Auction Duration Presets */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between px-1">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400 flex items-center gap-1.5">
                        <Clock className="w-3 h-3 text-orange-500" />
                        <span>Auction Duration</span>
                      </label>
                    </div>
                    <div className="grid grid-cols-6 gap-1.5">
                      {DURATION_PRESETS.map((preset) => {
                        const active = durationPreset === preset.value;
                        return (
                          <button
                            key={preset.value}
                            type="button"
                            onClick={() => setDurationPreset(preset.value)}
                            className={`py-2.5 px-1 rounded-xl text-[10px] sm:text-[11px] font-black uppercase tracking-tight sm:tracking-wider transition-all border ${
                              active
                                ? 'bg-orange-500 text-gray-900 border-orange-500 shadow-md shadow-orange-500/20'
                                : 'bg-gray-100 dark:bg-white/5 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-white/10 hover:border-orange-500/40'
                            }`}
                          >
                            {preset.label}
                          </button>
                        );
                      })}
                    </div>

                    {durationPreset === 'custom' && (
                      <div className="pt-1.5 animate-in fade-in slide-in-from-top-1 duration-200">
                        <input
                          type="datetime-local"
                          value={customDeadline}
                          onChange={(e) => setCustomDeadline(e.target.value)}
                          className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl px-4 py-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all dark:text-white"
                        />
                      </div>
                    )}
                  </div>

                  {/* Optional Scheduled Start Time */}
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => setScheduleStart((prev) => !prev)}
                      className="w-full flex items-center justify-between px-4 py-3 rounded-2xl bg-gray-100/80 dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:border-orange-500/30 transition-all"
                    >
                      <span className="flex items-center gap-2 text-[11px] font-black uppercase tracking-wider text-gray-700 dark:text-gray-200">
                        <Calendar className="w-3.5 h-3.5 text-orange-500" />
                        Schedule Start Time
                      </span>
                      <span
                        className={`w-10 h-5 rounded-full p-0.5 transition-colors flex items-center ${
                          scheduleStart ? 'bg-orange-500 justify-end' : 'bg-gray-300 dark:bg-white/15 justify-start'
                        }`}
                      >
                        <span className="w-4 h-4 rounded-full bg-white shadow-sm" />
                      </span>
                    </button>

                    {scheduleStart && (
                      <div className="animate-in fade-in slide-in-from-top-1 duration-200">
                        <input
                          type="datetime-local"
                          value={startDateTime}
                          onChange={(e) => setStartDateTime(e.target.value)}
                          className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl px-4 py-3 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all dark:text-white"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* SFT Quantity */}
              {nftToSell.type === 'SFT' && parseInt(nftToSell.balance || '1') > 1 && (
                <div className="space-y-2 animate-in fade-in slide-in-from-top-2 duration-300">
                  <div className="flex justify-between px-1">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-gray-400">Set Listing Quantity</label>
                    <button
                      type="button"
                      onClick={() => setSellQuantity(nftToSell.balance || '1')}
                      className="text-[10px] font-black text-orange-500 uppercase tracking-widest hover:underline"
                    >
                      Max ({nftToSell.balance})
                    </button>
                  </div>
                  <div className="relative group/input">
                    <input
                      type="number"
                      value={sellQuantity}
                      onChange={(e) => setSellQuantity(e.target.value)}
                      max={nftToSell.balance}
                      min="1"
                      className="w-full bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-2xl px-5 py-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-orange-500/50 transition-all dark:text-white"
                    />
                  </div>
                  {mode === 'auction' && (
                    <p className="text-[9px] text-orange-500/80 font-bold uppercase tracking-widest px-1">
                      SFT auctions are sold together as a single lot
                    </p>
                  )}
                </div>
              )}

              {/* Validation Error Hint */}
              {validationError && (
                <p className="text-[11px] font-bold text-red-500 bg-red-500/10 border border-red-500/20 rounded-xl px-3.5 py-2.5">
                  {validationError}
                </p>
              )}
            </div>
          </div>
        </div>

        <button
          onClick={handleSubmit}
          disabled={!canList}
          className="w-full py-5 bg-gradient-to-r from-orange-500 to-yellow-500 text-gray-900 font-black rounded-3xl shadow-2xl shadow-orange-500/20 hover:scale-[1.02] active:scale-95 transition-all flex items-center justify-center space-x-2 disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed"
        >
          <span>{mode === 'auction' ? 'Start Auction' : 'List Now'}</span>
          {mode === 'auction' ? <Gavel className="w-5 h-5" /> : <DollarSign className="w-5 h-5" />}
        </button>
        <p className="text-[10px] text-gray-500 font-bold text-center mt-6 uppercase tracking-widest">Powered by <a href="https://oox.art" target="_blank" rel="noopener noreferrer" className="text-orange-500 hover:underline">oox.art</a></p>
        </div>
      </GlassCard>
    </div>
  );
};
