'use client';

import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { X, DollarSign, Send, Folder, Flame, Trash2 } from 'lucide-react';
import { GlassCard, GlassButton } from '@/components/liquid-glass';
import type { NormalizedNft } from '@/helpers';
import type { UserFolder } from './types';

interface MultiSelectFloatingBarProps {
  selectedNfts: NormalizedNft[];
  activeFolder: UserFolder | null;
  cancelSelection: () => void;
  onOpenMultiSell: () => void;
  onOpenMultiSend: () => void;
  onOpenMoveModal: () => void;
  onOpenMultiBurn: () => void;
  onOpenRemoveConfirmation: () => void;
}

export const MultiSelectFloatingBar: React.FC<MultiSelectFloatingBarProps> = ({
  selectedNfts,
  activeFolder,
  cancelSelection,
  onOpenMultiSell,
  onOpenMultiSend,
  onOpenMoveModal,
  onOpenMultiBurn,
  onOpenRemoveConfirmation,
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (selectedNfts.length === 0 || !mounted) return null;

  return createPortal(
    <>
      {/* Mobile Bottom Bar (< md) — portaled to document.body so iOS Safari never detaches it on toolbar collapse */}
      <div
        className="md:hidden fixed inset-x-0 bottom-0 z-[120] bg-white/95 dark:bg-[#121215]/95 backdrop-blur-2xl border-t border-gray-200 dark:border-white/10 p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-[0_-10px_40px_rgba(0,0,0,0.3)] animate-in slide-in-from-bottom duration-300"
        style={{ transform: 'translate3d(0, 0, 0)' }}
      >
        <div className="max-w-md mx-auto space-y-3">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <span className="text-sm font-black text-gray-900 dark:text-white">
                {selectedNfts.length} Selected
              </span>
              <span className="text-[10px] text-orange-500 font-black uppercase tracking-wider bg-orange-500/10 px-2 py-0.5 rounded-full border border-orange-500/20">
                Multi-Select
              </span>
            </div>
            <button
              onClick={cancelSelection}
              className="text-xs font-bold text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors p-1"
            >
              Cancel
            </button>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <button
              onClick={onOpenMultiSell}
              className="flex flex-col items-center justify-center py-2.5 px-2 bg-gradient-to-r from-orange-500 to-amber-500 text-gray-950 font-black text-xs rounded-2xl active:scale-95 transition-all shadow-md shadow-orange-500/20 gap-1"
            >
              <DollarSign className="w-4 h-4 stroke-[2.5]" />
              <span>List ({selectedNfts.length})</span>
            </button>

            <button
              onClick={onOpenMultiSend}
              className="flex flex-col items-center justify-center py-2.5 px-2 bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/15 text-gray-900 dark:text-white font-bold text-xs rounded-2xl border border-gray-200 dark:border-white/10 active:scale-95 transition-all gap-1"
            >
              <Send className="w-4 h-4 text-orange-500 dark:text-orange-400" />
              <span>Send</span>
            </button>

            <button
              onClick={onOpenMoveModal}
              className="flex flex-col items-center justify-center py-2.5 px-2 bg-gray-100 dark:bg-white/10 hover:bg-gray-200 dark:hover:bg-white/15 text-gray-900 dark:text-white font-bold text-xs rounded-2xl border border-gray-200 dark:border-white/10 active:scale-95 transition-all gap-1"
            >
              <Folder className="w-4 h-4 text-amber-500 dark:text-amber-400" />
              <span>Move</span>
            </button>

            <button
              onClick={onOpenMultiBurn}
              className="flex flex-col items-center justify-center py-2.5 px-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 dark:text-red-400 font-bold text-xs rounded-2xl border border-red-500/20 active:scale-95 transition-all gap-1"
            >
              <Flame className="w-4 h-4 text-red-500" />
              <span>Burn</span>
            </button>

            {activeFolder && (
              <button
                onClick={onOpenRemoveConfirmation}
                className="flex flex-col items-center justify-center py-2.5 px-2 bg-red-500/10 hover:bg-red-500/20 text-red-500 dark:text-red-400 font-bold text-xs rounded-2xl border border-red-500/20 active:scale-95 transition-all gap-1"
              >
                <Trash2 className="w-4 h-4 text-red-500" />
                <span>Remove</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Desktop Floating Bar (>= md) — Liquid Glass */}
      <div className="max-md:hidden fixed bottom-8 inset-x-0 z-[120] flex justify-center pointer-events-none px-4">
        <GlassCard
          live
          blur={10}
          tint={0.68}
          className="pointer-events-auto rounded-full px-6 py-3 flex items-center gap-6 animate-in fade-in slide-in-from-bottom-6 duration-300"
        >
          <div className="flex items-center gap-4">
            <button
              onClick={cancelSelection}
              className="p-2 hover:bg-black/10 dark:hover:bg-white/10 rounded-full transition-colors text-gray-500 dark:text-gray-300 hover:text-gray-900 dark:hover:text-white"
              aria-label="Cancel selection"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="h-6 w-px bg-black/10 dark:bg-white/20" />
            <div className="flex items-center gap-2.5">
              <span className="text-sm font-black whitespace-nowrap">
                {selectedNfts.length} Selected
              </span>
              <span className="text-[10px] text-orange-500 dark:text-orange-400 font-extrabold uppercase tracking-widest bg-orange-500/15 px-2.5 py-0.5 rounded-full border border-orange-500/30 whitespace-nowrap">
                Multi-Select
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <GlassButton
              material="tinted"
              size="md"
              onClick={onOpenMultiSell}
              icon={<DollarSign className="w-4 h-4 stroke-[2.5]" />}
              iconPosition="start"
              className="h-[42px] bg-[#FF5C00] text-white font-black text-sm shadow-lg shadow-orange-500/25"
            >
              List on OOX ({selectedNfts.length})
            </GlassButton>

            <GlassButton
              material="clear"
              size="md"
              onClick={onOpenMultiSend}
              icon={<Send className="w-4 h-4 text-orange-500 dark:text-orange-400" />}
              iconPosition="start"
              className="h-[42px] font-bold text-sm"
            >
              Send
            </GlassButton>

            <GlassButton
              material="clear"
              size="md"
              onClick={onOpenMoveModal}
              icon={<Folder className="w-4 h-4 text-amber-500 dark:text-amber-400" />}
              iconPosition="start"
              className="h-[42px] font-bold text-sm"
            >
              Move
            </GlassButton>

            <GlassButton
              material="tinted"
              size="md"
              onClick={onOpenMultiBurn}
              icon={<Flame className="w-4 h-4 text-white" />}
              iconPosition="start"
              className="h-[42px] bg-red-500/90 text-white font-bold text-sm"
            >
              Burn
            </GlassButton>

            {activeFolder && (
              <GlassButton
                material="tinted"
                size="md"
                onClick={onOpenRemoveConfirmation}
                icon={<Trash2 className="w-4 h-4 text-white" />}
                iconPosition="start"
                className="h-[42px] bg-red-500/90 text-white font-bold text-sm"
              >
                Remove
              </GlassButton>
            )}
          </div>
        </GlassCard>
      </div>
    </>,
    document.body
  );
};
