import React from 'react';
import { X, Folder, Plus } from 'lucide-react';
import { GlassCard } from '@/components/liquid-glass';

interface FolderType {
  id: string;
  name: string;
  itemCount: number;
}

interface MoveModalProps {
  isOpen: boolean;
  onClose: () => void;
  maxFolders: number;
  firebaseFolders: FolderType[];
  isSelectionMode: boolean;
  handleMoveMultipleNfts: (folderId: string) => void;
  handleMoveNft: (folderId: string) => void;
  setIsCreateModalOpen: (isOpen: boolean) => void;
}

export const MoveModal: React.FC<MoveModalProps> = ({
  isOpen,
  onClose,
  maxFolders,
  firebaseFolders,
  isSelectionMode,
  handleMoveMultipleNfts,
  handleMoveNft,
  setIsCreateModalOpen,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[250] flex items-end md:items-center justify-center p-0 md:p-4 animate-in fade-in duration-300 overscroll-contain" style={{ touchAction: 'none' }}>
      <div className="absolute inset-0 bg-black/70 backdrop-blur-xl" onClick={onClose}></div>
      <GlassCard blur={14} tint={0.84} className="relative w-full max-w-lg rounded-t-3xl md:rounded-3xl p-8 pb-[calc(2.5rem+env(safe-area-inset-bottom))] md:p-10 animate-in slide-in-from-bottom-full md:zoom-in-95 md:slide-in-from-bottom-0 duration-300 max-h-[88dvh] md:max-h-[85vh] flex flex-col overflow-hidden" style={{ touchAction: 'auto' }}>
        {/* Mobile Drag Indicator */}
        <div className="absolute top-3 left-1/2 -translate-x-1/2 w-12 h-1.5 bg-gray-200 dark:bg-white/10 rounded-full md:hidden" />
        <div className="flex items-center justify-between mb-6 shrink-0">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-orange-500/10 flex items-center justify-center border border-orange-500/20">
              <Folder className="w-6 h-6 text-orange-500" />
            </div>
            <div>
              <h3 className="text-xl font-black dark:text-white">Move to Folder</h3>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Organize your collection</p>
            </div>
          </div>
          <button onClick={onClose} className="w-10 h-10 rounded-full inline-flex items-center justify-center bg-gray-100/80 dark:bg-white/5 hover:bg-gray-200/80 dark:hover:bg-white/10 transition-all active:scale-95 shrink-0">
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-3 pr-1 pb-2 scrollbar-hide" style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}>
          <button
            onClick={() => {
              if (firebaseFolders.length >= maxFolders) {
                alert(`You've reached the limit of ${maxFolders} folders!`);
                return;
              }
              onClose();
              setIsCreateModalOpen(true);
            }}
            className="w-full flex items-center gap-4 p-4 rounded-2xl bg-orange-50 dark:bg-orange-500/10 border-2 border-dashed border-orange-200 dark:border-orange-500/20 hover:border-orange-500/50 hover:bg-orange-500/20 transition-all text-left group"
          >
            <div className="w-10 h-10 rounded-xl bg-white dark:bg-white/10 flex items-center justify-center group-hover:bg-orange-500 group-hover:text-white transition-colors shadow-sm text-orange-500 group-hover:shadow-orange-500/20">
              <Plus className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h4 className="font-black text-orange-600 dark:text-orange-400 text-sm">Create New Folder</h4>
              <p className="text-[10px] text-orange-500/70 font-bold uppercase tracking-widest">Move instantly</p>
            </div>
          </button>

          {firebaseFolders.map((folder) => (
            <button
              key={folder.id}
              onClick={() => {
                if (isSelectionMode) {
                  handleMoveMultipleNfts(folder.id);
                } else {
                  handleMoveNft(folder.id);
                }
              }}
              className="w-full flex items-center gap-4 p-4 rounded-2xl bg-gray-50 dark:bg-white/5 border border-gray-100 dark:border-white/10 hover:border-orange-500/50 hover:bg-orange-500/5 transition-all text-left group"
            >
              <div className="w-10 h-10 rounded-xl bg-gray-200 dark:bg-white/10 flex items-center justify-center group-hover:bg-orange-500 group-hover:text-white transition-colors">
                <Folder className="w-5 h-5" />
              </div>
              <div className="flex-1">
                <h4 className="font-black text-gray-900 dark:text-white text-sm">{folder.name}</h4>
                <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">{folder.itemCount} items</p>
              </div>
            </button>
          ))}
        </div>
      </GlassCard>
    </div>
  );
};
