'use client';

import React, { memo } from 'react';
import { X, Sparkles, Smartphone, Palette, Gavel, Crown, ArrowRight } from 'lucide-react';
import { GlassCard } from '@/components/liquid-glass';

interface WhatsNewModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const FEATURES = [
  {
    icon: Sparkles,
    iconWrap: 'bg-orange-500/15 border-orange-500/25 text-orange-500',
    title: 'Same Design, More Immediate',
    description: 'Refined Liquid Glass interface with instant navigation and cleaner controls.',
  },
  {
    icon: Smartphone,
    iconWrap: 'bg-blue-500/15 border-blue-500/25 text-blue-500',
    title: 'Optimized for Mobile',
    description: 'Faster loading, progressive scrolling, and a dedicated mobile filter experience.',
  },
  {
    icon: Palette,
    iconWrap: 'bg-purple-500/15 border-purple-500/25 text-purple-500',
    title: 'Custom Folder Colors',
    description: 'Personalize your folders with 8 vibrant label & border colors and smart sorting.',
  },
  {
    icon: Gavel,
    iconWrap: 'bg-emerald-500/15 border-emerald-500/25 text-emerald-500',
    title: 'Deeper OOX Integration',
    description: 'Monitor all your OOX listings, change prices, withdraw, and create timed auctions.',
  },
  {
    icon: Crown,
    iconWrap: 'bg-yellow-500/15 border-yellow-500/25 text-yellow-500',
    title: 'Unlock PRO with $ONX',
    description: 'Get full access to Bacon Wallet PRO features directly with $ONX.',
  },
];

export const WhatsNewModal: React.FC<WhatsNewModalProps> = memo(({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[320] flex items-end md:items-center justify-center p-0 md:p-4 animate-in fade-in duration-300 overscroll-contain"
      style={{ touchAction: 'none' }}
    >
      <div className="absolute inset-0 bg-black/75 backdrop-blur-xl" onClick={onClose} />

      <GlassCard
        blur={14}
        tint={0.86}
        className="relative w-full max-w-lg rounded-t-3xl md:rounded-3xl max-h-[90dvh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-full md:zoom-in-95 md:slide-in-from-bottom-0 duration-300"
      >
        {/* Mobile Drag Indicator */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-gray-300/70 dark:bg-white/20 rounded-full md:hidden z-20 pointer-events-none" />

        {/* Ambient Orange Glow */}
        <div className="pointer-events-none absolute -top-20 -right-20 w-56 h-56 rounded-full bg-orange-500/15 blur-3xl" />

        {/* Scrollable Content */}
        <div
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain scrollbar-hide p-6 pt-8 pb-[calc(1.75rem+env(safe-area-inset-bottom))] md:p-8"
          style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-4 mb-6">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <img
                  src="/bacon-icon.png"
                  alt="Bacon Wallet 2.0"
                  className="w-14 h-14 rounded-2xl object-cover shadow-lg shadow-orange-500/30"
                />
                <span className="absolute -top-2 -right-2 rotate-12 px-2 py-0.5 rounded-full bg-[#16161a] border border-orange-500/60 text-orange-500 text-[9px] font-black tracking-wider shadow-md">
                  2.0
                </span>
              </div>
              <div>
                <span className="inline-block text-[10px] font-black uppercase tracking-[0.22em] text-orange-500 mb-0.5">
                  Major Update
                </span>
                <h2 className="text-2xl font-black tracking-tight text-gray-900 dark:text-white leading-tight">
                  Welcome to 2.0
                </h2>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="w-10 h-10 rounded-full inline-flex items-center justify-center bg-gray-100/80 dark:bg-white/5 hover:bg-gray-200/80 dark:hover:bg-white/10 text-gray-400 hover:text-orange-500 transition-all active:scale-95 shrink-0"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Features List */}
          <div className="space-y-3 mb-7">
            {FEATURES.map(({ icon: Icon, iconWrap, title, description }) => (
              <div
                key={title}
                className="flex items-start gap-3.5 p-3.5 rounded-2xl bg-gray-100/70 dark:bg-white/[0.04] border border-gray-200/70 dark:border-white/[0.08] transition-colors hover:border-orange-500/30"
              >
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${iconWrap}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-black text-gray-900 dark:text-white leading-snug">
                    {title}
                  </h3>
                  <p className="text-xs font-medium text-gray-500 dark:text-gray-400 leading-relaxed mt-0.5">
                    {description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Primary CTA */}
          <button
            type="button"
            onClick={onClose}
            className="w-full py-4 rounded-2xl bg-gradient-to-r from-orange-500 to-yellow-500 text-gray-900 font-black text-sm shadow-xl shadow-orange-500/25 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <span>Explore Bacon Wallet 2.0</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </GlassCard>
    </div>
  );
});

WhatsNewModal.displayName = 'WhatsNewModal';
