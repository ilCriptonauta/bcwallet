import React from 'react';
import { Trash2 } from 'lucide-react';
import { GlassCard } from '@/components/liquid-glass';

interface RemoveConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedCount: number;
  onConfirm: () => void;
}

export const RemoveConfirmationModal: React.FC<RemoveConfirmationModalProps> = ({
  isOpen,
  onClose,
  selectedCount,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[250] flex items-end md:items-center justify-center p-0 md:p-4 animate-in fade-in duration-300 overscroll-contain" style={{ touchAction: 'none' }}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-xl" onClick={onClose}></div>
      <GlassCard blur={14} tint={0.84} className="relative w-full max-w-sm rounded-t-[2.5rem] md:rounded-[2.5rem] p-8 pb-[calc(2.5rem+env(safe-area-inset-bottom))] md:p-10 animate-in slide-in-from-bottom-full md:zoom-in-95 md:slide-in-from-bottom-0 duration-300 max-h-[90dvh] overflow-y-auto overscroll-contain scrollbar-hide" style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}>
        {/* Mobile Drag Indicator */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-gray-200 dark:bg-white/10 rounded-full md:hidden" />
        <div className="flex items-center gap-4 mb-6">
          <div className="w-12 h-12 rounded-2xl bg-red-500/10 flex items-center justify-center border border-red-500/20 shrink-0">
            <Trash2 className="w-6 h-6 text-red-500" />
          </div>
          <div>
            <h3 className="text-xl font-black dark:text-white">Remove Items</h3>
            <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest leading-relaxed">Required Action</p>
          </div>
        </div>

        <p className="text-gray-600 dark:text-gray-300 text-sm font-medium leading-relaxed mb-8">
          The selected {selectedCount > 1 ? 'items' : 'item'} will be removed from the folder but will remain in your wallet. Are you sure you want to proceed?
        </p>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={onClose}
            className="w-full flex items-center justify-center py-3 md:py-4 px-6 bg-gray-100 dark:bg-white/5 hover:bg-gray-200 dark:hover:bg-white/10 dark:text-white rounded-[1.5rem] font-black text-sm md:text-base transition-all active:scale-95"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            className="w-full flex items-center justify-center py-3 md:py-4 px-6 bg-red-500 hover:bg-red-600 text-white rounded-[1.5rem] font-black text-sm md:text-base hover:scale-[1.02] shadow-xl shadow-red-500/20 transition-all active:scale-95"
          >
            Confirm
          </button>
        </div>
      </GlassCard>
    </div>
  );
};
