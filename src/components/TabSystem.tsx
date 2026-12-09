'use client';

import { createPortal } from 'react-dom';
import React, { useCallback, useDeferredValue, useEffect, useRef, useState, useMemo } from 'react';
import BigNumber from 'bignumber.js';
import {
  X, Folder, Plus, LayoutDashboard, Search,
  DollarSign, Send, Flame, Download, Heart, Settings,
  Zap, ArrowLeft, Lock, Trash2, Share2, Square, LayoutGrid,
  TrendingUp, TrendingDown, Clock, Users, User,
  Copy, Check, ExternalLink, Filter, CheckSquare, Tag, RotateCcw, Gavel, RefreshCw
} from 'lucide-react';
import { useGetAccountInfo, useGetNetworkConfig } from '@/lib';
import { useAccountNfts, type NormalizedNft } from '@/helpers';
import { useFirebaseFolders } from '@/hooks/useFirebaseFolders';
import { useNftTransactions } from '@/hooks/useNftTransactions';
import { GalleryGrid } from './GalleryGrid';
import { NftCardSkeleton } from './NftCardSkeleton';
import { BurnModal } from './modals/BurnModal';
import { SellModal } from './modals/SellModal';
import { ChangePriceModal } from './modals/ChangePriceModal';
import { MobileFilterSheet } from './modals/MobileFilterSheet';
import { MultiSellModal } from './modals/MultiSellModal';
import { MultiSendModal } from './modals/MultiSendModal';
import { MultiBurnModal } from './modals/MultiBurnModal';
import { MoveModal } from './modals/MoveModal';
import { RemoveConfirmationModal } from './modals/RemoveConfirmationModal';
import { CreateFolderModal } from './modals/CreateFolderModal';
import { ShareFolderModal } from './modals/ShareFolderModal';
import { AssetSendModal } from './modals/AssetSendModal';
import { NftMedia } from './NftMedia';
import { useWebHaptics } from 'web-haptics/react';
import { usePortfolioTracker } from '@/hooks/usePortfolioTracker';
import { PortfolioSummaryCard } from './PortfolioSummaryCard';
import { 
  type ViewMode, 
  type TabId, 
  type SelectedItem, 
  type UserFolder, 
  type TabSystemProps, 
  FOLDER_LABEL_COLORS,
  type FolderLabelColorId,
  OOX_CONTRACT_ADDRESS, 
  OOX_PAYMENT_TOKENS 
} from './tab/types';
import { NftActivityHistory } from './tab/NftActivityHistory';
import { MultiSelectFloatingBar } from './tab/MultiSelectFloatingBar';
import { ListedGrid } from './tab/ListedGrid';
import { NftDetailModal } from './tab/NftDetailModal';
import { GlassTabs, GlassButton, GlassCard } from '@/components/liquid-glass';
import { fetchOOXPaymentTokens, formatAmount, type OOXPaymentToken, type SellListingOptions } from '@/lib/oox';
import { useOoxListings, type OoxListedItem } from '@/hooks/useOoxListings';
import { useOoxRarityBatch } from '@/hooks/useOoxRarity';
import { useProgressiveRender } from '@/hooks/useProgressiveRender';


const TabSystem: React.FC<TabSystemProps> = ({ isFullVersion }) => {
  const haptics = useWebHaptics();
  const [viewMode, setViewMode] = useState<ViewMode>('Collectibles');

  const [searchQuery, setSearchQuery] = useState('');
  const deferredSearchQuery = useDeferredValue(searchQuery);
  const [isSearchExpanded, setIsSearchExpanded] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);

  const [activeTab, setActiveTabState] = useState<TabId>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('bcw_activeTab') as TabId) || 'Overview';
    }
    return 'Overview';
  });

  const [activeFolder, setActiveFolder] = useState<UserFolder | null>(null);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [openFolderMenuId, setOpenFolderMenuId] = useState<string | number | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [activeCollectionId, setActiveCollectionId] = useState<string | null>(null);
  const [selectedNfts, setSelectedNfts] = useState<NormalizedNft[]>([]);

  const [isLargeGrid, setIsLargeGridState] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('bcw_isLargeGrid') === 'true';
    }
    return false;
  });
  const { network } = useGetNetworkConfig();
  const accountInfo = useGetAccountInfo();
  const walletAddress = accountInfo?.account?.address;
  const {
    folders: firebaseFolders,
    folderContents: firebaseFolderContents,
    favorites: firebaseFavorites,
    favoriteCollections: firebaseFavoriteCollections,
    isPro: firebaseIsPro,
    preferences: firebasePreferences,
    createFolder: fbCreateFolder,
    deleteFolder: fbDeleteFolder,
    addItemToFolder: fbAddItemToFolder,
    addItemsToFolder: fbAddItemsToFolder,
    removeItemFromFolder: fbRemoveItemFromFolder,
    removeItemsFromFolder: fbRemoveItemsFromFolder,
    toggleFavorite: fbToggleFavorite,
    toggleFavoriteCollection: fbToggleFavoriteCollection,
    updatePreferences: fbUpdatePreferences,
    setFolderCover: fbSetFolderCover,
    setFolderLabelColor: fbSetFolderLabelColor,
    reconcileOwnedNfts: fbReconcileOwnedNfts
  } = useFirebaseFolders(walletAddress);

  const [filterType, setFilterType] = useState<'ALL' | 'NFT' | 'SFT'>('ALL');
  const [isMobileFilterOpen, setIsMobileFilterOpen] = useState(false);
  const selectedNftIds = useMemo(() => new Set(selectedNfts.map((n) => n.identifier)), [selectedNfts]);
  const favoriteNftIds = useMemo(() => new Set(firebaseFavorites.map((f) => f.identifier)), [firebaseFavorites]);
  const favoriteCollectionIds = useMemo(() => new Set(firebaseFavoriteCollections), [firebaseFavoriteCollections]);
  const [sortBy, setSortBy] = useState<'DEFAULT' | 'AZ' | 'COUNT' | 'FLOOR' | 'RAREST'>('DEFAULT');
  const [folderSortBy, setFolderSortBy] = useState<'DEFAULT' | 'AZ' | 'COLOR' | 'COUNT' | 'VALUE'>('DEFAULT');
  const [selectedCollectionFilter, setSelectedCollectionFilter] = useState<string | null>(null);
  const [toastNotice, setToastNotice] = useState<{ message: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [folderToDelete, setFolderToDelete] = useState<string | null>(null);

  const showToast = (message: string, type: 'success' | 'info' | 'error' = 'info') => {
    setToastNotice({ message, type });
    setTimeout(() => {
      setToastNotice((prev) => (prev?.message === message ? null : prev));
    }, 3200);
  };

  const isMainTabActive = viewMode === 'Collectibles' && (activeTab === 'Overview' || activeTab === 'SFTs' || activeTab === 'Collections');
  const nftsQuery = useAccountNfts({
    address: walletAddress,
    collection: selectedCollectionFilter || undefined,
    enabled: isMainTabActive,
    pageSize: 100
  });

  const progressiveGrid = useProgressiveRender({
    totalCount: Math.max(nftsQuery.items.length, firebaseFavorites.length),
    initialCount: 48,
    step: 48,
    resetKey: `${viewMode}:${activeTab}:${activeCollectionId || ''}:${filterType}:${deferredSearchQuery}:${selectedCollectionFilter || ''}`,
  });

  // Automatically load all pages when viewing Collections or a specific collection so no items are missed
  useEffect(() => {
    if ((activeTab === 'Collections' || activeCollectionId) && nftsQuery.hasMore && !nftsQuery.isLoading) {
      void nftsQuery.loadMore();
    }
  }, [activeTab, activeCollectionId, nftsQuery.hasMore, nftsQuery.isLoading, nftsQuery.loadMore]);

  // Auto-reconcile Firebase folders & favorites when the complete unfiltered wallet NFT list is loaded
  const reconciledRef = useRef(false);
  useEffect(() => {
    if (
      !reconciledRef.current &&
      walletAddress &&
      !selectedCollectionFilter &&
      !nftsQuery.isLoading &&
      !nftsQuery.hasMore &&
      !nftsQuery.error &&
      nftsQuery.items.length > 0
    ) {
      reconciledRef.current = true;
      const ownedSet = new Set(nftsQuery.items.map((n) => n.identifier));
      void fbReconcileOwnedNfts(ownedSet);
    }
  }, [walletAddress, selectedCollectionFilter, nftsQuery.isLoading, nftsQuery.hasMore, nftsQuery.error, nftsQuery.items, fbReconcileOwnedNfts]);

  const [ooxPaymentTokens, setOoxPaymentTokens] = useState<OOXPaymentToken[]>(OOX_PAYMENT_TOKENS);

  useEffect(() => {
    let active = true;
    fetchOOXPaymentTokens(network?.chainId).then((tokens) => {
      if (active && tokens.length > 0) {
        setOoxPaymentTokens(tokens);
      }
    });
    return () => { active = false; };
  }, [network?.chainId]);

  const { 
    handleSendNft: _handleSendNft, 
    handleBurnNft: _handleBurnNft, 
    handleSellNft: _handleSellNft,
    handleSellMultipleNfts: _handleSellMultipleNfts,
    handleSendMultipleNfts: _handleSendMultipleNfts,
    handleBurnMultipleNfts: _handleBurnMultipleNfts,
    handleWithdrawListing: _handleWithdrawListing,
    handleChangeListingPrice: _handleChangeListingPrice,
  } = useNftTransactions({
    walletAddress,
    network,
    setItems: nftsQuery.setItems,
    OOX_PAYMENT_TOKENS: ooxPaymentTokens,
    OOX_CONTRACT_ADDRESS,
  });

  const ooxListings = useOoxListings({
    walletAddress,
    chainId: network?.chainId,
    apiAddress: network?.apiAddress,
    marketplaceContract: OOX_CONTRACT_ADDRESS,
    enabled: activeTab === 'Listed' && viewMode === 'Collectibles',
  });

  const nftIdentifiersForRarity = useMemo(
    () => nftsQuery.items.filter((i) => i.type === 'NFT').map((i) => i.identifier),
    [nftsQuery.items]
  );
  const ooxRarity = useOoxRarityBatch(nftIdentifiersForRarity, sortBy === 'RAREST');

  const portfolio = usePortfolioTracker(nftsQuery.items, walletAddress);

  // Sync Firestore preferences → local state (cross-device sync)
  const prefsAppliedRef = React.useRef(false);
  useEffect(() => {
    if (!firebasePreferences || Object.keys(firebasePreferences).length === 0) return;
    if (prefsAppliedRef.current) return;
    prefsAppliedRef.current = true;

    if (firebasePreferences.activeTab) {
      setActiveTabState(firebasePreferences.activeTab as TabId);
      localStorage.setItem('bcw_activeTab', firebasePreferences.activeTab);
    }
    if (firebasePreferences.isLargeGrid !== undefined) {
      setIsLargeGridState(firebasePreferences.isLargeGrid);
      localStorage.setItem('bcw_isLargeGrid', String(firebasePreferences.isLargeGrid));
    }
  }, [firebasePreferences]);

  const setActiveTab = (t: TabId) => {
    setActiveTabState(t);
    localStorage.setItem('bcw_activeTab', t);
    fbUpdatePreferences({ activeTab: t });
  };
  const setIsLargeGrid = (v: boolean) => {
    setIsLargeGridState(v);
    localStorage.setItem('bcw_isLargeGrid', String(v));
    fbUpdatePreferences({ isLargeGrid: v });
  };

  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const [showValueCard, setShowValueCard] = useState(false);
  const [isSelectionMode, setIsSelectionMode] = useState(false);

  useEffect(() => {
    const handleToggleValue = (e: Event) => {
      const customEv = e as CustomEvent;
      if (customEv.detail?.show !== undefined) {
        setShowValueCard(customEv.detail.show);
      } else {
        setShowValueCard(prev => !prev);
      }
    };
    window.addEventListener('toggle-nfts-value-card', handleToggleValue);
    return () => window.removeEventListener('toggle-nfts-value-card', handleToggleValue);
  }, []);
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);
  const [nftToSend, setNftToSend] = useState<NormalizedNft | null>(null);
  const [isSellModalOpen, setIsSellModalOpen] = useState(false);
  const [isChangePriceModalOpen, setIsChangePriceModalOpen] = useState(false);
  const [listingToChangePrice, setListingToChangePrice] = useState<OoxListedItem | null>(null);
  const [openListedMenuId, setOpenListedMenuId] = useState<number | null>(null);
  const [isMultiSellModalOpen, setIsMultiSellModalOpen] = useState(false);
  const [isMultiSendModalOpen, setIsMultiSendModalOpen] = useState(false);
  const [isMultiBurnModalOpen, setIsMultiBurnModalOpen] = useState(false);

  // Available collections covering 100% of the logged-in wallet
  const availableCollections = useMemo(() => {
    if (portfolio.collectionStats && portfolio.collectionStats.length > 0) {
      return portfolio.collectionStats
        .filter(c => c.collection !== 'BCNPASS-40e72d')
        .map(c => ({
          id: c.collection,
          name: c.collectionName,
          count: c.count
        }));
    }

    const map = new Map<string, { id: string; name: string; count: number }>();
    for (const item of nftsQuery.items) {
      if (!item.collection || item.collection === 'BCNPASS-40e72d') continue;
      const existing = map.get(item.collection);
      const qty = item.balance ? parseInt(item.balance, 10) || 1 : 1;
      if (existing) {
        existing.count += qty;
      } else {
        map.set(item.collection, {
          id: item.collection,
          name: item.collectionName || item.collection,
          count: qty,
        });
      }
    }
    return Array.from(map.values());
  }, [portfolio.collectionStats, nftsQuery.items]);
  const [nftToSell, setNftToSell] = useState<NormalizedNft | null>(null);
  const [isBurnModalOpen, setIsBurnModalOpen] = useState(false);
  const [nftToBurn, setNftToBurn] = useState<NormalizedNft | null>(null);
  const [burnQuantity, setBurnQuantity] = useState('1');
  const [sellPrice, setSellPrice] = useState('');
  const [sellQuantity, setSellQuantity] = useState('1');
  const [selectedPaymentToken, setSelectedPaymentToken] = useState('EGLD');
  const [recipient, setRecipient] = useState('');
  const [sendQuantity, setSendQuantity] = useState('1');
  const [folderTitle, setFolderTitle] = useState('');
  const [folderDesc, setFolderDesc] = useState('');
  const [selectedItem, setSelectedItem] = useState<SelectedItem | null>(null);
  const [isMoveModalOpen, setIsMoveModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [folderToShare, setFolderToShare] = useState<UserFolder | null>(null);
  const [shareLinkCopied, setShareLinkCopied] = useState(false);
  const [isRemoveConfirmationOpen, setIsRemoveConfirmationOpen] = useState(false);
  const [nftToMove, setNftToMove] = useState<NormalizedNft | null>(null);
  const [collectionFloorPrice, setCollectionFloorPrice] = useState<string | null>(null);
  const [collectionDetails, setCollectionDetails] = useState<{
    description?: string;
    holderCount?: number;
    nftCount?: number;
  } | null>(null);
  const [itemFloorPrice, setItemFloorPrice] = useState<string | null>(null);
  const longPressTimer = useRef<NodeJS.Timeout | null>(null);
  const isLongPressActive = useRef(false);
  const touchStartPos = useRef<{ x: number; y: number } | null>(null);

  // No longer needed: local localStorage effects removed since we use Firebase real-time sync.

  // Lock body scroll when any modal is open (prevents iOS scroll-through)
  const isAnyModalOpen = !!(selectedItem || isSendModalOpen || isSellModalOpen || isChangePriceModalOpen || isMobileFilterOpen || isBurnModalOpen || isMoveModalOpen || isCreateModalOpen || isShareModalOpen || isRemoveConfirmationOpen || isMultiSellModalOpen || isMultiSendModalOpen || isMultiBurnModalOpen);
  useEffect(() => {
    if (isAnyModalOpen) {
      const scrollY = window.scrollY;
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.left = '0';
      document.body.style.right = '0';
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.position = '';
        document.body.style.top = '';
        document.body.style.left = '';
        document.body.style.right = '';
        document.body.style.overflow = '';
        window.scrollTo(0, scrollY);
      };
    }
  }, [isAnyModalOpen]);

  // Fetch floor price when an NFT detail is opened
  useEffect(() => {
    if (selectedItem?.collection) {
      setItemFloorPrice(null);
      fetch(`https://api.oox.art/collections/${selectedItem.collection}/auction/stats`)
        .then(res => res.json())
        .then((data: { minPrice?: string; activeAuctions?: number }) => {
          if (data.minPrice && data.activeAuctions && data.activeAuctions > 0) {
            const floor = new BigNumber(data.minPrice).dividedBy(new BigNumber(10).pow(18));
            setItemFloorPrice(floor.toFixed(floor.lt(1) ? 4 : 2) + ' EGLD');
          } else {
            setItemFloorPrice('—');
          }
        })
        .catch(() => setItemFloorPrice('—'));
    } else {
      setItemFloorPrice(null);
    }
  }, [selectedItem?.collection, selectedItem?.identifier]);

  const handleCreateFolder = async () => {
    if (!folderTitle.trim()) return;

    if (firebaseFolders.length >= maxFolders) {
      showToast(`You've reached the limit of ${maxFolders} folders!${!hasProAccess ? ' Get a Bacon PASS license to unlock up to 50 folders.' : ''}`, 'error');
      return;
    }

    const newFolderId = await fbCreateFolder(folderTitle, folderDesc);

    if (newFolderId) {
      if (isSelectionMode && selectedNfts.length > 0) {
        handleMoveMultipleNfts(newFolderId);
      } else if (nftToMove) {
        handleMoveNft(newFolderId);
      }
    }

    setFolderTitle('');
    setFolderDesc('');
    setIsCreateModalOpen(false);
    showToast('Folder created successfully!', 'success');
  };

  const handleDeleteFolder = async (e: React.MouseEvent, folderId: string | number) => {
    e.stopPropagation();
    setOpenFolderMenuId(null);
    setFolderToDelete(folderId.toString());
  };

  const confirmDeleteFolder = async () => {
    if (!folderToDelete) return;
    await fbDeleteFolder(folderToDelete);
    setFolderToDelete(null);
    showToast('Folder deleted. Your NFTs remain safe in your wallet.', 'info');
  };

  const handleShareFolder = (e: React.MouseEvent, folder: UserFolder) => {
    e.stopPropagation();
    setFolderToShare(folder);
    setShareLinkCopied(false);
    setIsShareModalOpen(true);
    setOpenFolderMenuId(null);
  };

  const handleMoveNft = async (targetFolderId: string | number) => {
    if (!nftToMove) return;
    await fbAddItemToFolder(targetFolderId.toString(), nftToMove);
    setIsMoveModalOpen(false);
    setNftToMove(null);
    setOpenMenuId(null);
  };

  const openMoveModal = (e: React.MouseEvent, nft: NormalizedNft) => {
    e.stopPropagation();
    setNftToMove(nft);
    setIsMoveModalOpen(true);
  };

  const openSendModal = (e: React.MouseEvent, nft: NormalizedNft) => {
    e.stopPropagation();
    setNftToSend(nft);
    setRecipient('');
    setSendQuantity('1');
    setIsSendModalOpen(true);
    setOpenMenuId(null);
  };

  const openBurnModal = (e: React.MouseEvent, nft: NormalizedNft) => {
    e.stopPropagation();
    setNftToBurn(nft);
    setBurnQuantity('1');
    setIsBurnModalOpen(true);
    setOpenMenuId(null);
  };

  const handleSendNft = () => {
    if (!nftToSend || !recipient) return;
    return _handleSendNft(nftToSend, recipient, sendQuantity, () => {
      setIsSendModalOpen(false);
      setNftToSend(null);
    });
  };

  const handleBurnNft = () => {
    if (!nftToBurn) return;
    return _handleBurnNft(nftToBurn, burnQuantity, () => {
      setIsBurnModalOpen(false);
      setNftToBurn(null);
    });
  };

  const openSellModal = (e: React.MouseEvent, nft: NormalizedNft) => {
    e.stopPropagation();
    setNftToSell(nft);
    setSellPrice('');
    setSellQuantity('1');
    setSelectedPaymentToken('EGLD');
    setIsSellModalOpen(true);
    setOpenMenuId(null);
  };

  const handleWithdrawSuccess = useCallback((listing: OoxListedItem) => {
    ooxListings.removeListingOptimistic(listing.auctionId);

    const withdrawnQty = Math.max(1, parseInt(listing.quantity || '1', 10) || 1);
    nftsQuery.setItems((prev) => {
      const existing = prev.find((n) => n.identifier === listing.identifier);
      if (existing) {
        const currentBalance = parseInt(existing.balance || '1', 10) || 1;
        return prev.map((n) =>
          n.identifier === listing.identifier
            ? { ...n, balance: String(currentBalance + withdrawnQty) }
            : n
        );
      }

      const restoredNft: NormalizedNft = {
        identifier: listing.identifier,
        name: listing.displayName,
        collection: listing.collection,
        collectionName: listing.collectionName,
        imageUrl: listing.imageUrl,
        originalImageUrl: listing.originalImageUrl || listing.imageUrl,
        thumbnailUrl: listing.thumbnailUrl || null,
        type: listing.assetType,
        balance: String(withdrawnQty),
        mimeType: listing.mimeType,
        metadata: {
          ...(listing.description ? { description: listing.description } : {}),
          ...(listing.attributes ? { attributes: listing.attributes } : {}),
        },
      };
      return [restoredNft, ...prev];
    });

    showToast(`${listing.displayName} withdrawn & returned to your wallet!`, 'success');

    // Sync with MultiversX API once the block finalizes
    setTimeout(() => {
      void nftsQuery.refetch();
    }, 7000);
  }, [ooxListings, nftsQuery]);

  const handleSellNft = (options?: SellListingOptions) => {
    if (!nftToSell || !sellPrice) return;
    return _handleSellNft(nftToSell, sellPrice, sellQuantity, selectedPaymentToken, () => {
      setIsSellModalOpen(false);
      setNftToSell(null);
    }, options);
  };

  const handleMoveMultipleNfts = async (targetFolderId: string | number) => {
    if (selectedNfts.length === 0) return;

    await fbAddItemsToFolder(targetFolderId.toString(), selectedNfts);

    if (activeFolder && activeFolder.id !== targetFolderId.toString()) {
      if (activeFolder.id === 'favorites') {
        for (const nft of selectedNfts) {
          if (firebaseFavorites.some(f => f.identifier === nft.identifier)) {
            await fbToggleFavorite(nft);
          }
        }
      } else {
        await fbRemoveItemsFromFolder(activeFolder.id.toString(), selectedNfts.map(nft => nft.identifier));
      }
    }

    setIsMoveModalOpen(false);
    setIsSelectionMode(false);
    setSelectedNfts([]);
    setOpenMenuId(null);
  };

  const handleRemoveMultipleNfts = async () => {
    if (selectedNfts.length === 0 || !activeFolder) return;

    if (activeFolder.id === 'favorites') {
      for (const nft of selectedNfts) {
        if (firebaseFavorites.some(f => f.identifier === nft.identifier)) {
          await fbToggleFavorite(nft);
        }
      }
    } else {
      await fbRemoveItemsFromFolder(activeFolder.id.toString(), selectedNfts.map(nft => nft.identifier));
    }

    setIsSelectionMode(false);
    setSelectedNfts([]);
    setOpenMenuId(null);
    setIsRemoveConfirmationOpen(false);
  };

  const toggleSelection = (nft: NormalizedNft) => {
    setSelectedNfts(prev => {
      const isAlreadySelected = prev.some(n => n.identifier === nft.identifier);
      if (isAlreadySelected) {
        const filtered = prev.filter(n => n.identifier !== nft.identifier);
        if (filtered.length === 0) setIsSelectionMode(false);
        return filtered;
      } else {
        setIsSelectionMode(true);
        return [...prev, nft];
      }
    });
  };

  const startLongPress = (nft: NormalizedNft, e?: React.TouchEvent) => {
    isLongPressActive.current = false;
    if (e?.touches?.[0]) {
      touchStartPos.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    } else {
      touchStartPos.current = null;
    }
    longPressTimer.current = setTimeout(() => {
      isLongPressActive.current = true;
      setIsSelectionMode(true);
      setSelectedNfts(prev => {
        if (!prev.some(n => n.identifier === nft.identifier)) {
          return [...prev, nft];
        }
        return prev;
      });
      haptics.trigger('medium');
    }, 400);
  };

  const clearLongPress = () => {
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!touchStartPos.current || !longPressTimer.current) return;
    const dx = e.touches[0].clientX - touchStartPos.current.x;
    const dy = e.touches[0].clientY - touchStartPos.current.y;
    if (Math.abs(dx) > 10 || Math.abs(dy) > 10) {
      clearLongPress();
    }
  };



  const toggleFavorite = (e: React.MouseEvent, nft: NormalizedNft) => {
    e.stopPropagation();
    fbToggleFavorite(nft);
  };

  const toggleFavoriteCollection = (e: React.MouseEvent, collectionId: string) => {
    e.stopPropagation();
    fbToggleFavoriteCollection(collectionId);
    haptics.trigger('light');
  };

  const [gridColumns, setGridColumns] = useState(2);
  const nftGridRef = useRef<HTMLDivElement>(null);
  const nftSentinelRef = useRef<HTMLDivElement>(null);



  const menuRef = useRef<HTMLDivElement>(null);
  const listedMenuRef = useRef<HTMLDivElement>(null);
  const folderMenuRef = useRef<HTMLDivElement>(null);

  // Tab sliding indicator
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [tabIndicatorStyle, setTabIndicatorStyle] = useState<React.CSSProperties>({ left: 0, width: 0, opacity: 0 });

  useEffect(() => {
    const activeEl = tabRefs.current[activeTab];
    if (activeEl) {
      const parent = activeEl.parentElement;
      if (parent) {
        const parentRect = parent.getBoundingClientRect();
        const elRect = activeEl.getBoundingClientRect();
        setTabIndicatorStyle({
          left: elRect.left - parentRect.left,
          width: elRect.width,
          opacity: 1,
        });
      }
    }
  }, [activeTab, viewMode]);

  const dynamicUserFolders: UserFolder[] = [
    {
      id: "favorites",
      name: 'Favorites',
      description: 'Your favorite assets in one place.',
      itemCount: firebaseFavorites.length,
      previewImages: firebaseFavorites.length > 0
        ? firebaseFavorites.slice(0, 4).map(n => n.imageUrl || n.identifier)
        : []
    },
    ...firebaseFolders
  ];

  const tabs: { id: string; label: string }[] = [
    { id: 'Overview', label: 'Overview' },
    { id: 'Collections', label: 'Collections' },
    { id: 'Listed', label: 'Listed' },
    { id: 'favorites', label: 'Favorites' }
  ];

  const cancelSelection = () => {
    setIsSelectionMode(false);
    setSelectedNfts([]);
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) setOpenMenuId(null);
      if (listedMenuRef.current && !listedMenuRef.current.contains(event.target as Node)) setOpenListedMenuId(null);
      if (folderMenuRef.current && !folderMenuRef.current.contains(event.target as Node)) setOpenFolderMenuId(null);
      if (searchContainerRef.current && !searchContainerRef.current.contains(event.target as Node)) {
        setIsSearchExpanded((prev) => (searchQuery.trim() === '' ? false : prev));
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [searchQuery]);



  useEffect(() => {
    const computeColumns = () => {
      const width = window.innerWidth;
      let cols = width >= 1024 ? 4 : width >= 768 ? 3 : 2;
      if (isLargeGrid) {
        cols = width >= 768 ? 2 : 1;
      }
      setGridColumns(cols);
    };

    computeColumns();
    window.addEventListener('resize', computeColumns);
    return () => window.removeEventListener('resize', computeColumns);
  }, [isLargeGrid]);



  const renderContextMenu = (i: number, nft: NormalizedNft) => {
    if (openMenuId !== i) return null;
    const contentJSX = (
      <>
        {/* Mobile Backdrop */}
        <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm md:hidden animate-in fade-in duration-200" onClick={(e) => { e.stopPropagation(); setOpenMenuId(null); }} />
        <div
          ref={menuRef}
          onClick={(e) => e.stopPropagation()}
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          className="fixed md:absolute bottom-0 md:bottom-12 left-0 right-0 md:left-auto md:-right-2 z-[70] w-full md:w-48 animate-in slide-in-from-bottom-full md:slide-in-from-bottom-2 md:zoom-in-95 duration-300"
        >
          <GlassCard
            blur={12}
            tint={0.8}
            className="w-full rounded-t-3xl md:rounded-2xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] md:p-1.5"
          >
            <div className="w-12 h-1.5 bg-gray-300/60 dark:bg-white/20 rounded-full mx-auto mb-6 md:hidden" />
            <button onClick={(e) => openSellModal(e, nft)} className="w-full flex items-center justify-between px-4 py-4 md:px-3 md:py-2.5 rounded-2xl md:rounded-xl text-sm md:text-xs font-bold text-gray-800 dark:text-gray-100 hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all">
              <div className="flex items-center gap-4 md:gap-2"><DollarSign className="w-5 h-5 md:w-4 md:h-4 text-green-500" /><span>List on OOX</span></div>
            </button>
            <button onClick={(e) => openSendModal(e, nft)} className="w-full flex items-center justify-between px-4 py-4 md:px-3 md:py-2.5 rounded-2xl md:rounded-xl text-sm md:text-xs font-bold text-gray-800 dark:text-gray-100 hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all">
              <div className="flex items-center gap-4 md:gap-2"><Send className="w-5 h-5 md:w-4 md:h-4 text-blue-500" /><span>Send</span></div>
            </button>
            <button onClick={(e) => openMoveModal(e, nft)} className="w-full flex items-center justify-between px-4 py-4 md:px-3 md:py-2.5 rounded-2xl md:rounded-xl text-sm md:text-xs font-bold text-gray-800 dark:text-gray-100 hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all">
              <div className="flex items-center gap-4 md:gap-2"><Folder className="w-5 h-5 md:w-4 md:h-4 text-orange-500" /><span>Move to Folder</span></div>
            </button>
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenuId(null);
                if (!hasProAccess) {
                  showToast('This feature is only for PRO users. Get a Bacon PASS license to unlock it!', 'error');
                  return;
                }
                const avatarUrl = nft.originalImageUrl || nft.imageUrl;
                fbUpdatePreferences({ avatarUrl });
                showToast('Avatar successfully updated!', 'success');
              }} 
              className="w-full flex items-center justify-between px-4 py-4 md:px-3 md:py-2.5 rounded-2xl md:rounded-xl text-sm md:text-xs font-bold text-gray-800 dark:text-gray-100 hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all"
            >
              <div className="flex items-center gap-4 md:gap-2">
                {hasProAccess ? <User className="w-5 h-5 md:w-4 md:h-4 text-purple-500" /> : <Lock className="w-5 h-5 md:w-4 md:h-4 text-gray-400" />}
                <span className={!hasProAccess ? "text-gray-400" : ""}>{hasProAccess ? "Set as Avatar" : "Pro Feature: Avatar"}</span>
              </div>
            </button>
            {viewMode === 'Management' && activeFolder && activeFolder.id !== 'favorites' && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenMenuId(null);
                  void fbSetFolderCover(activeFolder.id.toString(), nft.identifier);
                  showToast('Folder cover updated!', 'success');
                }}
                className="w-full flex items-center justify-between px-4 py-4 md:px-3 md:py-2.5 rounded-2xl md:rounded-xl text-sm md:text-xs font-bold text-gray-800 dark:text-gray-100 hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all"
              >
                <div className="flex items-center gap-4 md:gap-2">
                  <Square className="w-5 h-5 md:w-4 md:h-4 text-amber-500" />
                  <span>Set as Folder Cover</span>
                </div>
              </button>
            )}
            <button 
              onClick={(e) => {
                e.stopPropagation();
                setOpenMenuId(null);
                toggleSelection(nft);
              }} 
              className="w-full flex items-center justify-between px-4 py-4 md:px-3 md:py-2.5 rounded-2xl md:rounded-xl text-sm md:text-xs font-bold text-gray-800 dark:text-gray-100 hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all"
            >
              <div className="flex items-center gap-4 md:gap-2">
                <CheckSquare className="w-5 h-5 md:w-4 md:h-4 text-orange-500" />
                <span>{selectedNftIds.has(nft.identifier) ? 'Deselect' : 'Select'}</span>
              </div>
            </button>
            <div className="h-[1px] bg-black/10 dark:bg-white/10 my-2 md:my-1" />
            <button onClick={(e) => openBurnModal(e, nft)} className="w-full flex items-center justify-between px-4 py-4 md:px-3 md:py-2.5 rounded-2xl md:rounded-xl text-sm md:text-xs font-bold text-red-500 hover:bg-red-500/10 active:scale-95 transition-all">
              <div className="flex items-center gap-4 md:gap-2"><Flame className="w-5 h-5 md:w-4 md:h-4" /><span>Burn</span></div>
            </button>
          </GlassCard>
        </div>
      </>
    );
    if (mounted && window.innerWidth < 768) {
      return createPortal(contentJSX, document.body);
    }
    return contentJSX;
  };

  const renderCardOverlayActions = (nft: NormalizedNft) => {
    const isFav = favoriteNftIds.has(nft.identifier);
    const isSelected = selectedNftIds.has(nft.identifier);
    const showSelect = isSelected || isSelectionMode || selectedNfts.length > 0;
    return (
      <div
        className="absolute top-3 left-3 z-30 flex items-center gap-2"
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={(e) => toggleFavorite(e, nft)}
          className={`w-9 h-9 rounded-full inline-flex items-center justify-center backdrop-blur-md border shadow-lg transition-all active:scale-95 ${
            isFav
              ? 'bg-orange-500 border-orange-400/50 text-white shadow-orange-500/25'
              : 'bg-white/75 dark:bg-black/45 border-white/50 dark:border-white/15 text-gray-800 dark:text-white hover:bg-white/90 dark:hover:bg-black/60'
          }`}
          aria-label={isFav ? 'Remove from favorites' : 'Add to favorites'}
        >
          <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
        </button>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            toggleSelection(nft);
          }}
          className={`w-9 h-9 rounded-full inline-flex items-center justify-center backdrop-blur-md border shadow-lg transition-all duration-200 active:scale-95 ${
            isSelected
              ? 'bg-orange-500 border-orange-400/50 text-white opacity-100'
              : showSelect
              ? 'bg-white/75 dark:bg-black/45 border-white/50 dark:border-white/15 text-gray-800 dark:text-white opacity-100'
              : 'bg-white/75 dark:bg-black/45 border-white/50 dark:border-white/15 text-gray-800 dark:text-white opacity-0 group-hover:opacity-100'
          }`}
          title={isSelected ? 'Deselect' : 'Select'}
          aria-label={isSelected ? 'Deselect' : 'Select'}
        >
          <CheckSquare className="w-4 h-4" />
        </button>
      </div>
    );
  };

  const renderCardGearButton = (i: number, nft: NormalizedNft) => (
    <div
      className="relative shrink-0"
      onMouseDown={(e) => e.stopPropagation()}
      onTouchStart={(e) => e.stopPropagation()}
    >
      <button
        type="button"
        onClick={(e) => toggleMenu(e, i)}
        className={`w-9 h-9 rounded-full inline-flex items-center justify-center backdrop-blur-md border transition-all active:scale-95 ${
          openMenuId === i
            ? 'bg-orange-500 border-orange-500 text-white shadow-lg shadow-orange-500/25'
            : 'bg-gray-100/90 dark:bg-white/10 border-gray-200/90 dark:border-white/15 text-gray-600 dark:text-gray-300 hover:text-orange-500 hover:border-orange-500/40'
        }`}
        aria-label="NFT actions"
      >
        <Settings className={`w-4 h-4 transition-transform duration-500 ${openMenuId === i ? 'rotate-180' : 'group-hover:rotate-45'}`} />
      </button>
      {renderContextMenu(i, nft)}
    </div>
  );

  const hasProAccess = useMemo(() => {
    return firebaseIsPro || isFullVersion || nftsQuery.items.some(nft => nft.collection === 'BCNPASS-40e72d');
  }, [firebaseIsPro, isFullVersion, nftsQuery.items]);

  const maxFolders = hasProAccess ? 50 : 3;

  useEffect(() => {
    if (!isMainTabActive) {
      return;
    }
    if (!nftSentinelRef.current) {
      return;
    }

    const el = nftSentinelRef.current;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          void nftsQuery.loadMore();
        }
      },
      {
        root: null,
        rootMargin: '1000px 0px'
      }
    );

    io.observe(el);
    return () => io.disconnect();
  }, [isMainTabActive, nftsQuery]);









  const handleDownload = (e: React.MouseEvent, imageUrl: string, name: string) => {
    e.preventDefault();
    e.stopPropagation();

    // Close menu immediately for instant feedback
    setOpenMenuId(null);

    if (!imageUrl) return;

    // Detect if cross-origin.
    // NFT images on multiversx.com or IPFS gateways usually don't allow CORS blob fetches.
    // For these, we MUST call window.open synchronously to preserve the user gesture.
    const isCrossOrigin = imageUrl.includes('http') && !imageUrl.includes(window.location.host);

    if (isCrossOrigin) {
      window.open(imageUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    const startDownload = async () => {
      try {
        const response = await fetch(imageUrl, { mode: 'cors' });
        if (response.ok) {
          const blob = await response.blob();
          const url = window.URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.style.display = 'none';
          a.href = url;
          a.download = `${name.replace(/\s+/g, '_') || 'nft'}.png`;
          document.body.appendChild(a);
          a.click();
          setTimeout(() => {
            document.body.removeChild(a);
            window.URL.revokeObjectURL(url);
          }, 1000);
          return;
        }
      } catch (err) {
        console.warn('Blob download failed, falling back to window.open', err);
      }
      window.open(imageUrl, '_blank', 'noopener,noreferrer');
    };

    void startDownload();
  };

  const handleCollectionClick = (collectionId: string) => {
    setActiveCollectionId(collectionId);
    setCollectionFloorPrice(null);
    setCollectionDetails(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });

    fetch(`https://api.oox.art/collections/${collectionId}/auction/stats`)
      .then(res => res.json())
      .then((data: { minPrice?: string; activeAuctions?: number }) => {
        if (data.minPrice && data.activeAuctions && data.activeAuctions > 0) {
          const floor = new BigNumber(data.minPrice).dividedBy(new BigNumber(10).pow(18));
          setCollectionFloorPrice(floor.toFixed(floor.lt(1) ? 4 : 2));
        } else {
          setCollectionFloorPrice(null);
        }
      })
      .catch(() => setCollectionFloorPrice(null));

    fetch(`${network.apiAddress}/collections/${collectionId}`)
      .then(res => res.json())
      .then((data: any) => {
        setCollectionDetails({
          description: data?.assets?.description,
          holderCount: data?.holderCount,
          nftCount: data?.nftCount
        });
      })
      .catch(() => setCollectionDetails(null));
  };

  const handleNftClick = (index: number, nft: NormalizedNft) => {
    if (isLongPressActive.current) {
      isLongPressActive.current = false;
      return;
    }
    if (isSelectionMode || selectedNfts.length > 0) {
      toggleSelection(nft);
      return;
    }
    setSelectedItem({
      id: index,
      tab: 'NFTs',
      identifier: nft.identifier,
      collection: nft.collection,
      imageUrl: nft.imageUrl || `https://picsum.photos/seed/NFTs-${index}/1200/1200`,
      originalImageUrl: nft.originalImageUrl,
      thumbnailUrl: nft.thumbnailUrl,
      mimeType: nft.mimeType,
      name: nft.name,
      type: nft.type,
      balance: nft.balance,
      attributes: nft.metadata?.attributes as { trait_type: string; value: string }[] || [],
      description: nft.metadata?.description || '',
      tags: ['MultiversX'],
      floorPrice: '—'
    });
  };

  const handleFolderClick = (folder: UserFolder) => {
    setActiveFolder(folder);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const toggleMenu = (e: React.MouseEvent, id: number) => { e.stopPropagation(); setOpenMenuId(openMenuId === id ? null : id); };
  const toggleFolderMenu = (e: React.MouseEvent, id: string | number) => { e.stopPropagation(); setOpenFolderMenuId(openFolderMenuId === id ? null : id); };
  const closeCollection = () => setActiveCollectionId(null);


  const renderCollectibles = () => {
    if (activeTab === 'Listed') {
      return (
        <ListedGrid
          listings={ooxListings.listings}
          isLoading={ooxListings.isLoading}
          error={ooxListings.error}
          searchQuery={deferredSearchQuery}
          selectedCollectionFilter={selectedCollectionFilter}
          isLargeGrid={isLargeGrid}
          openListedMenuId={openListedMenuId}
          listedMenuRef={listedMenuRef}
          onToggleMenu={(id) => {
            haptics.trigger('selection');
            setOpenListedMenuId(id);
          }}
          onRefresh={() => {
            haptics.trigger('selection');
            void ooxListings.refetch();
          }}
          onSelectListing={(listing) => {
            haptics.trigger('selection');
            setOpenListedMenuId(null);
            setSelectedItem({
              id: listing.auctionId,
              tab: 'Listed',
              imageUrl: listing.imageUrl,
              originalImageUrl: listing.originalImageUrl,
              thumbnailUrl: listing.thumbnailUrl || null,
              mimeType: listing.mimeType,
              identifier: listing.identifier,
              collection: listing.collection,
              name: listing.displayName,
              attributes: listing.attributes,
              description: listing.description,
              tags: listing.tags,
              type: listing.assetType,
              balance: listing.quantity,
              ooxListing: listing,
            });
          }}
          onChangePrice={(listing) => {
            setListingToChangePrice(listing);
            setIsChangePriceModalOpen(true);
          }}
          onWithdraw={(listing) => {
            void _handleWithdrawListing(listing.auctionId, listing.displayName, () => {
              handleWithdrawSuccess(listing);
            });
          }}
        />
      );
    }

    if (nftsQuery.isLoading && nftsQuery.items.length === 0) {
      return (
        <div className="py-6 space-y-6 animate-in fade-in duration-500">
          <NftCardSkeleton count={10} />
        </div>
      );
    }

    const searchLower = deferredSearchQuery.toLowerCase();
    const allItems = nftsQuery.items.filter(item => {
      const matchesSearch = !deferredSearchQuery ||
        (item.name && item.name.toLowerCase().includes(searchLower)) ||
        (item.collection && item.collection.toLowerCase().includes(searchLower));

      const isOfficialLicense = item.collection === 'BCNPASS-40e72d';
      if (isOfficialLicense) return false;

      if (filterType === 'NFT' && item.type !== 'NFT') return false;
      if (filterType === 'SFT' && item.type !== 'SFT') return false;
      if (selectedCollectionFilter && item.collection !== selectedCollectionFilter) return false;

      return matchesSearch;
    });

    const floorMap = new Map<string, number>();
    for (const stat of portfolio.collectionStats) {
      floorMap.set(stat.collection, stat.floorEgld || 0);
    }

    if (sortBy === 'AZ') {
      allItems.sort((a, b) => (a.name || a.identifier).localeCompare(b.name || b.identifier, undefined, { sensitivity: 'base' }));
    } else if (sortBy === 'COUNT') {
      allItems.sort((a, b) => (parseInt(b.balance || '1', 10) || 1) - (parseInt(a.balance || '1', 10) || 1));
    } else if (sortBy === 'FLOOR') {
      allItems.sort((a, b) => (floorMap.get(b.collection) || 0) - (floorMap.get(a.collection) || 0));
    } else if (sortBy === 'RAREST') {
      allItems.sort((a, b) => {
        const ra = ooxRarity.getRank(a.identifier);
        const rb = ooxRarity.getRank(b.identifier);
        if (ra === null && rb === null) return 0;
        if (ra === null) return 1;
        if (rb === null) return -1;
        return ra - rb;
      });
    }

    // Grouping logic used by Overview and Collections
    const collectionsMap = new Map<string, NormalizedNft[]>();
    for (const item of allItems) {
      const list = collectionsMap.get(item.collection) || [];
      list.push(item);
      collectionsMap.set(item.collection, list);
    }

    const displayFolders: { type: 'folder'; id: string; name: string; items: NormalizedNft[] }[] = [];

    for (const [id, list] of collectionsMap.entries()) {
      displayFolders.push({ type: 'folder', id, name: list[0].collectionName, items: list });
    }

    displayFolders.sort((a, b) => {
      const aFav = favoriteCollectionIds.has(a.id);
      const bFav = favoriteCollectionIds.has(b.id);
      if (aFav !== bFav) {
        return aFav ? -1 : 1;
      }
      if (sortBy === 'COUNT') {
        const diff = b.items.length - a.items.length;
        if (diff !== 0) return diff;
      } else if (sortBy === 'FLOOR') {
        const diff = (floorMap.get(b.id) || 0) - (floorMap.get(a.id) || 0);
        if (diff !== 0) return diff;
      }
      return (a.name || a.id).localeCompare(b.name || b.id, undefined, { sensitivity: 'base' });
    });

    // If viewing a specific collection
    if (activeCollectionId) {
      const collectionItems = collectionsMap.get(activeCollectionId) || [];
      const allCollectionSelected =
        collectionItems.length > 0 &&
        collectionItems.every((item) => selectedNftIds.has(item.identifier));

      const handleToggleSelectAllCollection = () => {
        if (collectionItems.length === 0) return;
        if (allCollectionSelected) {
          const collectionIds = new Set(collectionItems.map((i) => i.identifier));
          setSelectedNfts((prev) => {
            const next = prev.filter((n) => !collectionIds.has(n.identifier));
            if (next.length === 0) setIsSelectionMode(false);
            return next;
          });
        } else {
          setIsSelectionMode(true);
          setSelectedNfts((prev) => {
            const existingIds = new Set(prev.map((n) => n.identifier));
            const toAdd = collectionItems.filter((i) => !existingIds.has(i.identifier));
            return [...prev, ...toAdd];
          });
        }
        haptics.trigger('medium');
      };

      return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center space-x-4">
            <button
              onClick={closeCollection}
              className="p-3 rounded-2xl bg-gray-100 dark:bg-white/5 hover:bg-orange-500/10 hover:text-orange-500 transition-all border border-transparent dark:border-white/5 group"
            >
              <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            </button>
            <div className="flex items-center gap-3 min-w-0">
              <div className="min-w-0">
                <h2 className="text-2xl font-black dark:text-white text-gray-900 truncate">
                  {collectionItems[0]?.collectionName || 'Collection'}
                </h2>
                <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">
                  {collectionItems.length} assets
                </p>
              </div>
              <button
                type="button"
                onClick={(e) => toggleFavoriteCollection(e, activeCollectionId)}
                className={`p-2.5 rounded-2xl transition-all active:scale-90 border shrink-0 ${
                  firebaseFavoriteCollections.includes(activeCollectionId)
                    ? 'bg-orange-500 text-white border-orange-500 shadow-lg shadow-orange-500/20'
                    : 'bg-gray-100 dark:bg-white/5 text-gray-400 hover:text-orange-500 border-transparent dark:border-white/5'
                }`}
                title={firebaseFavoriteCollections.includes(activeCollectionId) ? 'Remove collection from favorites' : 'Favorite collection'}
              >
                <Heart className={`w-4 h-4 ${firebaseFavoriteCollections.includes(activeCollectionId) ? 'fill-current' : ''}`} />
              </button>
            </div>
            {collectionFloorPrice && (
              <a
                href={`https://oox.art/marketplace/collections/${activeCollectionId}`}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto px-4 py-2 bg-orange-500/10 border border-orange-500/20 rounded-2xl flex items-center gap-2 cursor-pointer hover:bg-orange-500/20 hover:scale-[1.02] active:scale-95 transition-all group"
              >
                <Zap className="w-3.5 h-3.5 text-orange-500 group-hover:rotate-12 transition-transform" />
                <div>
                  <p className="text-[9px] text-orange-500 font-black uppercase tracking-widest leading-none mb-0.5 mt-0.5">Floor</p>
                  <p className="text-sm font-black text-orange-500 leading-tight">{collectionFloorPrice} EGLD</p>
                </div>
              </a>
            )}
          </div>

          {(collectionDetails || collectionItems.length > 0) && (
            <div className="bg-gray-50 dark:bg-white/5 border border-gray-200 dark:border-white/10 rounded-3xl p-6 space-y-4">
              {collectionDetails?.description && (
                <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed max-w-3xl">
                  {collectionDetails.description}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-6">
                  {collectionDetails?.nftCount && (
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                        <LayoutGrid className="w-4 h-4 text-blue-500" />
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Total Items</p>
                        <p className="text-sm font-black dark:text-white">{collectionDetails.nftCount.toLocaleString()}</p>
                      </div>
                    </div>
                  )}
                  {collectionDetails?.holderCount && (
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-green-500/10 flex items-center justify-center border border-green-500/20">
                        <Users className="w-4 h-4 text-green-500" />
                      </div>
                      <div>
                        <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Holders</p>
                        <p className="text-sm font-black dark:text-white">{collectionDetails.holderCount.toLocaleString()}</p>
                      </div>
                    </div>
                  )}
                </div>

                {collectionItems.length > 0 && (
                  <button
                    type="button"
                    onClick={handleToggleSelectAllCollection}
                    className={`ml-auto px-4 py-2.5 rounded-2xl font-black text-xs uppercase tracking-wider flex items-center gap-2.5 transition-all duration-200 active:scale-95 cursor-pointer border ${
                      allCollectionSelected
                        ? 'bg-orange-500 text-white border-orange-500 shadow-lg shadow-orange-500/25 hover:bg-orange-600'
                        : 'bg-white dark:bg-white/5 text-gray-800 dark:text-white border-gray-200 dark:border-white/10 hover:border-orange-500/40 hover:bg-orange-500/10 hover:text-orange-500 dark:hover:text-orange-400 shadow-sm'
                    }`}
                  >
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                        allCollectionSelected
                          ? 'bg-white/20 text-white'
                          : 'bg-orange-500/10 text-orange-500 border border-orange-500/20'
                      }`}
                    >
                      <CheckSquare className="w-3.5 h-3.5" />
                    </div>
                    <span>{allCollectionSelected ? 'Deselect All' : 'Select All'}</span>
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                        allCollectionSelected
                          ? 'bg-black/20 text-white'
                          : 'bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-white/60'
                      }`}
                    >
                      {collectionItems.length}
                    </span>
                  </button>
                )}
              </div>
            </div>
          )}

          <div className={`grid ${isLargeGrid ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-2' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'} gap-3 md:gap-6`}>
            {collectionItems.slice(0, progressiveGrid.visibleCount).map((nft, i) => (
              <div
                key={nft.identifier}
                onClick={() => handleNftClick(i, nft)}
                onMouseDown={() => startLongPress(nft)}
                onMouseUp={clearLongPress}
                onMouseLeave={clearLongPress}
                onTouchStart={(e) => startLongPress(nft, e)}
                onTouchMove={handleTouchMove}
                onTouchEnd={clearLongPress}
                className={`nft-card group relative cursor-pointer overflow-visible rounded-3xl bg-white dark:bg-[#1a1a1a] border transition-all hover:shadow-2xl hover:shadow-orange-500/10 active:scale-[0.98] ${openMenuId === i ? 'z-40' : 'z-0'} ${selectedNftIds.has(nft.identifier) ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-gray-100 dark:border-white/5'}`}
              >
                <div className="aspect-square bg-transparent dark:bg-zinc-800/50 overflow-hidden rounded-t-3xl relative">
                  {selectedNftIds.has(nft.identifier) && (
                    <div className="absolute bottom-3 right-3 z-30 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white dark:border-[#1a1a1a] animate-in zoom-in-50 duration-200">
                      <Zap className="w-3 h-3 text-white fill-current" />
                    </div>
                  )}
                  {nft.type === 'SFT' && parseInt(nft.balance || '1') > 1 && (
                    <div className="absolute top-3 right-3 z-30 bg-orange-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-lg border-2 border-white dark:border-[#1a1a1a] animate-in zoom-in-50 duration-200">
                      {nft.balance} Assets
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity z-10" />
                  {renderCardOverlayActions(nft)}
                  <NftMedia
                    src={nft.imageUrl || `https://picsum.photos/seed/${nft.identifier}/400/400`}
                    alt={nft.name}
                    mimeType={nft.mimeType}
                    thumbnailFallback={nft.thumbnailUrl || undefined}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                  />
                </div>
                <div className="p-4 md:p-5 flex items-start justify-between gap-2 overflow-visible relative">
                  <div className="overflow-hidden">
                    <h3 className="text-sm font-black dark:text-white text-gray-900 group-hover:text-orange-500 transition-colors truncate">
                      {nft.name}
                    </h3>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase tracking-widest mt-1 truncate">
                      {nft.collectionName}
                    </p>
                  </div>
                  {renderCardGearButton(i, nft)}
                </div>
              </div>
            ))}
          </div>
          {collectionItems.length > progressiveGrid.visibleCount && (
            <div ref={progressiveGrid.sentinelRef} className="h-8 w-full" aria-hidden="true" />
          )}
        </div>
      );
    }

    // === SFTs Tab ===
    if (activeTab === 'SFTs') {
      const sftItems = allItems.filter(nft => nft.type === 'SFT');
      return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {!walletAddress && (
            <div className="text-center text-[10px] font-black uppercase tracking-widest text-slate-400">
              Login required to load SFTs
            </div>
          )}
          {sftItems.length === 0 && walletAddress && (
            <div className="text-center py-20 bg-gray-50 dark:bg-white/5 rounded-3xl border-2 border-dashed border-gray-200 dark:border-white/10">
              <Zap className="w-12 h-12 text-gray-300 dark:text-white/20 mx-auto mb-4" />
              <p className="text-sm font-bold text-gray-500">No SFTs found in your wallet</p>
            </div>
          )}

          <div className={`grid ${isLargeGrid ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-2' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'} gap-3 md:gap-6`}>
            {sftItems.slice(0, progressiveGrid.visibleCount).map((nft, i) => {
              const imageUrl = nft.imageUrl || `https://picsum.photos/seed/SFTs-${i}/400/400`;
              return (
                <div
                  key={nft.identifier}
                  onClick={() => handleNftClick(i, nft)}
                  onMouseDown={() => startLongPress(nft)}
                  onMouseUp={clearLongPress}
                  onMouseLeave={clearLongPress}
                  onTouchStart={(e) => startLongPress(nft, e)}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={clearLongPress}
                  className={`nft-card group relative cursor-pointer overflow-visible rounded-3xl bg-white dark:bg-[#1a1a1a] border transition-all hover:shadow-2xl hover:shadow-orange-500/10 active:scale-[0.98] ${openMenuId === i ? 'z-40' : 'z-0'} ${selectedNftIds.has(nft.identifier) ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-gray-100 dark:border-white/5'}`}
                >
                  <div className="aspect-square bg-transparent dark:bg-zinc-800/50 overflow-hidden rounded-t-3xl relative">
                    {selectedNftIds.has(nft.identifier) && (
                      <div className="absolute bottom-3 right-3 z-30 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white dark:border-[#1a1a1a] animate-in zoom-in-50 duration-200">
                        <Zap className="w-3 h-3 text-white fill-current" />
                      </div>
                    )}
                    {nft.type === 'SFT' && parseInt(nft.balance || '1') > 1 && (
                      <div className="absolute top-3 right-3 z-30 bg-orange-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-lg border-2 border-white dark:border-[#1a1a1a] animate-in zoom-in-50 duration-200">
                        {nft.balance} Assets
                      </div>
                    )}
                    <NftMedia
                      src={imageUrl}
                      alt={nft.name}
                      mimeType={nft.mimeType}
                      thumbnailFallback={nft.thumbnailUrl || undefined}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      loading="lazy"
                    />

                    {renderCardOverlayActions(nft)}
                  </div>
                  <div className="p-4 md:p-5 flex items-start justify-between gap-2 overflow-visible relative">
                    <div className="overflow-hidden">
                      <h3 className="text-sm font-black dark:text-white text-gray-900 group-hover:text-orange-500 transition-colors truncate">
                        {nft.name}
                      </h3>
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase tracking-widest mt-1 truncate">
                        {nft.collectionName}
                      </p>
                    </div>
                    {renderCardGearButton(i, nft)}
                  </div>
                </div>
              );
            })}
          </div>

          {sftItems.length > progressiveGrid.visibleCount && (
            <div ref={progressiveGrid.sentinelRef} className="h-8 w-full" aria-hidden="true" />
          )}
          <div ref={nftSentinelRef} className="h-1" />
        </div>
      );
    }

    // === Collections Tab ===
    if (activeTab === 'Collections') {
      return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {!walletAddress && (
            <div className="text-center text-[10px] font-black uppercase tracking-widest text-slate-400">
              Login required to load collections
            </div>
          )}
          {displayFolders.length === 0 && walletAddress && (
            <div className="text-center py-20 bg-gray-50 dark:bg-white/5 rounded-3xl border-2 border-dashed border-gray-200 dark:border-white/10">
              <Folder className="w-12 h-12 text-gray-300 dark:text-white/20 mx-auto mb-4" />
              <p className="text-sm font-bold text-gray-500">No collections found</p>
            </div>
          )}
          <div className={`grid ${isLargeGrid ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-2' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'} gap-3 md:gap-6`}>
            {displayFolders.map((folder) => {
              const isFavCollection = favoriteCollectionIds.has(folder.id);
              return (
                <div
                  key={folder.id}
                  onClick={() => handleCollectionClick(folder.id)}
                  className={`group relative cursor-pointer overflow-hidden rounded-3xl bg-white dark:bg-[#1a1a1a] border transition-all hover:shadow-2xl hover:shadow-orange-500/10 ${
                    isFavCollection
                      ? 'border-orange-500/40 dark:border-orange-500/30 shadow-lg shadow-orange-500/5'
                      : 'border-gray-100 dark:border-white/5'
                  }`}
                >
                  <div className="aspect-square bg-transparent dark:bg-zinc-800/30 overflow-hidden relative p-2 md:p-4">
                    <div
                      className="absolute top-3 left-3 z-30"
                      onMouseDown={(e) => e.stopPropagation()}
                      onTouchStart={(e) => e.stopPropagation()}
                    >
                      <GlassButton
                        size="sm"
                        material={isFavCollection ? 'tinted' : 'clear'}
                        tint={isFavCollection ? undefined : 0.32}
                        pull={false}
                        onClick={(e) => toggleFavoriteCollection(e, folder.id)}
                        className={`w-9 h-9 !px-0 shadow-lg ${
                          isFavCollection
                            ? 'bg-orange-500 text-white shadow-orange-500/25'
                            : 'text-white'
                        }`}
                        title={isFavCollection ? 'Remove from prioritized collections' : 'Favorite collection'}
                        aria-label={isFavCollection ? 'Remove from prioritized collections' : 'Favorite collection'}
                      >
                        <Heart className={`w-4 h-4 ${isFavCollection ? 'fill-current' : ''}`} />
                      </GlassButton>
                    </div>
                    {folder.items.slice(0, 3).reverse().map((nft, idx, arr) => {
                      const isTop = idx === arr.length - 1;
                      const rotation = isTop ? 'rotate-0' : idx === 0 ? '-rotate-6' : 'rotate-6';
                      const scale = isTop ? 'scale-100' : idx === 0 ? 'scale-90' : 'scale-95';
                      const zIndex = isTop ? 'z-20' : idx === 0 ? 'z-0' : 'z-10';
                      const opacity = isTop ? 'opacity-100' : 'opacity-40 group-hover:opacity-60';
                      return (
                        <div key={idx} className={`absolute inset-2 rounded-3xl overflow-hidden transition-all duration-500 shadow-2xl ${rotation} ${scale} ${zIndex} ${opacity}`}>
                          <NftMedia
                            src={nft.imageUrl || `https://picsum.photos/seed/${nft.identifier}/200/200`}
                            alt="preview"
                            mimeType={nft.mimeType}
                            thumbnailFallback={nft.thumbnailUrl || undefined}
                            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                          />
                          {isTop && (
                            <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                              <Folder className="w-10 h-10 text-white drop-shadow-lg" />
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {folder.items.length > 1 && (
                      <div className="absolute top-3 right-3 z-30 bg-orange-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-lg border-2 border-white dark:border-[#1a1a1a]">
                        {folder.items.length} Assets
                      </div>
                    )}
                  </div>
                  <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-2">
                    <h3 className="text-sm font-black dark:text-white text-gray-900 group-hover:text-orange-500 transition-colors truncate">
                      {folder.name}
                    </h3>
                  </div>
                </div>
              );
            })}
          </div>
          <div ref={nftSentinelRef} className="h-1" />
        </div>
      );
    }

    // === User Folder Tab ===
    const isUserFolderTab = !['Overview', 'SFTs', 'Collections'].includes(activeTab);
    if (isUserFolderTab) {
      const folderNfts = activeTab === 'favorites' ? firebaseFavorites : firebaseFolderContents[activeTab] || [];
      return (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {folderNfts.length === 0 ? (
            <div className="text-center py-20 bg-gray-50 dark:bg-white/5 rounded-3xl border-2 border-dashed border-gray-200 dark:border-white/10">
              <Folder className="w-12 h-12 text-gray-300 dark:text-white/20 mx-auto mb-4" />
              <p className="text-sm font-bold text-gray-500">This folder is empty. Move items here!</p>
            </div>
          ) : (
            <div className={`grid ${isLargeGrid ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-2' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'} gap-3 md:gap-6`}>
              {folderNfts.map((nft, i) => {
                const imageUrl = nft.imageUrl || `https://picsum.photos/seed/UserFolder-${i}/400/400`;
                return (
                  <div
                    key={nft.identifier}
                    onClick={() => handleNftClick(i, nft)}
                    onMouseDown={() => startLongPress(nft)}
                    onMouseUp={clearLongPress}
                    onMouseLeave={clearLongPress}
                    onTouchStart={(e) => startLongPress(nft, e)}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={clearLongPress}
                    className={`nft-card group relative cursor-pointer overflow-visible rounded-3xl bg-white dark:bg-[#1a1a1a] border transition-all hover:shadow-2xl hover:shadow-orange-500/10 active:scale-[0.98] ${openMenuId === i ? 'z-40' : 'z-0'} ${selectedNftIds.has(nft.identifier) ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-gray-100 dark:border-white/5'}`}
                  >
                    <div className="aspect-square bg-transparent dark:bg-zinc-800/50 overflow-hidden rounded-t-3xl relative">
                      {selectedNftIds.has(nft.identifier) && (
                        <div className="absolute bottom-3 right-3 z-30 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white dark:border-[#1a1a1a] animate-in zoom-in-50 duration-200">
                          <Zap className="w-3 h-3 text-white fill-current" />
                        </div>
                      )}
                      {nft.type === 'SFT' && parseInt(nft.balance || '1') > 1 && (
                        <div className="absolute top-3 right-3 z-30 bg-orange-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-lg border-2 border-white dark:border-[#1a1a1a] animate-in zoom-in-50 duration-200">
                          {nft.balance} Assets
                        </div>
                      )}
                      <NftMedia
                        src={imageUrl}
                        alt={nft.name}
                        mimeType={nft.mimeType}
                        thumbnailFallback={nft.thumbnailUrl || undefined}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                        loading="lazy"
                      />

                      {renderCardOverlayActions(nft)}
                    </div>
                    <div className="p-4 md:p-5 flex items-start justify-between gap-2 overflow-visible relative">
                      <div className="overflow-hidden">
                        <h3 className="text-sm font-black dark:text-white text-gray-900 group-hover:text-orange-500 transition-colors truncate">
                          {nft.name}
                        </h3>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase tracking-widest mt-1 truncate">
                          {nft.collectionName}
                        </p>
                      </div>
                      {renderCardGearButton(i, nft)}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    // === Overview Tab (default) ===
    // Final list: all individual items, no more collection grouping
    const finalItems = allItems.map(nft => ({ type: 'nft' as const, data: nft }));

    return (
      <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
        {!walletAddress && (
          <div className="text-center text-[10px] font-black uppercase tracking-widest text-slate-400">
            Login required to load NFTs
          </div>
        )}

        <div ref={nftGridRef} className={`grid ${isLargeGrid ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-2' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'} gap-3 md:gap-6`}>

          {finalItems.slice(0, progressiveGrid.visibleCount).map((item, i) => {
            const nft = item.data;
            const imageUrl = nft.imageUrl || `https://picsum.photos/seed/NFTs-${i}/400/400`;
            return (
              <div
                key={nft.identifier}
                onClick={() => handleNftClick(i, nft)}
                onMouseDown={() => startLongPress(nft)}
                onMouseUp={clearLongPress}
                onMouseLeave={clearLongPress}
                onTouchStart={(e) => startLongPress(nft, e)}
                onTouchMove={handleTouchMove}
                onTouchEnd={clearLongPress}
                className={`nft-card group relative cursor-pointer overflow-visible rounded-3xl bg-white dark:bg-[#1a1a1a] border transition-all hover:shadow-2xl hover:shadow-orange-500/10 active:scale-[0.98] ${openMenuId === i ? 'z-40' : 'z-0'} ${selectedNftIds.has(nft.identifier) ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-gray-100 dark:border-white/5'}`}
              >
                <div className="aspect-square bg-transparent dark:bg-zinc-800/50 overflow-hidden rounded-t-3xl relative">
                  {selectedNftIds.has(nft.identifier) && (
                    <div className="absolute bottom-3 right-3 z-30 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white dark:border-[#1a1a1a] animate-in zoom-in-50 duration-200">
                      <Zap className="w-3 h-3 text-white fill-current" />
                    </div>
                  )}
                  {nft.type === 'SFT' && parseInt(nft.balance || '1') > 1 && (
                    <div className="absolute top-3 right-3 z-30 bg-orange-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-lg border-2 border-white dark:border-[#1a1a1a] animate-in zoom-in-50 duration-200">
                      {nft.balance} Assets
                    </div>
                  )}
                  <NftMedia
                    src={imageUrl}
                    alt={nft.name}
                    mimeType={nft.mimeType}
                    thumbnailFallback={nft.thumbnailUrl || undefined}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    loading="lazy"
                  />

                  {renderCardOverlayActions(nft)}
                </div>
                <div className="p-4 md:p-5 flex items-start justify-between gap-2 overflow-visible relative">
                  <div className="overflow-hidden">
                    <h3 className="text-sm font-black dark:text-white text-gray-900 group-hover:text-orange-500 transition-colors truncate">
                      {nft.name}
                    </h3>
                    <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase tracking-widest mt-1 truncate">
                      {nft.collectionName}
                    </p>
                  </div>
                  {renderCardGearButton(i, nft)}
                </div>
              </div>
            );
          })}
        </div>

        {progressiveGrid.hasMore && (
          <div ref={progressiveGrid.sentinelRef} className="h-8 w-full" aria-hidden="true" />
        )}
        <div ref={nftSentinelRef} className="h-1" />

        {nftsQuery.error && (
          <div className="text-center text-[10px] font-black uppercase tracking-widest text-red-500">
            {nftsQuery.error}
          </div>
        )}
      </div>
    );
  };

  const renderManagementView = () => {
    const searchLower = deferredSearchQuery.toLowerCase();

    if (activeFolder) {
      if (activeFolder.id === "favorites") {
        return (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <button onClick={() => setActiveFolder(null)} className="p-3 rounded-2xl bg-gray-100 dark:bg-white/5 hover:bg-orange-500/10 hover:text-orange-500 transition-all border border-transparent dark:border-white/5 group"><ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" /></button>
                <div>
                  <h2 className="text-2xl font-black dark:text-white text-gray-900">{activeFolder.name}</h2>
                  <div className="flex flex-col space-y-1">
                    <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">{activeFolder.itemCount} items favorited</p>
                    {activeFolder.description && (
                      <p className="text-xs text-gray-400 font-medium italic">{activeFolder.description}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>
            {firebaseFavorites.filter(item => !searchQuery || (item.name && item.name.toLowerCase().includes(searchLower)) || (item.collection && item.collection.toLowerCase().includes(searchLower))).length === 0 ? (
              <div className="text-center py-20 bg-gray-50 dark:bg-white/5 rounded-3xl border-2 border-dashed border-gray-200 dark:border-white/10">
                <Heart className="w-12 h-12 text-gray-300 dark:text-white/20 mx-auto mb-4" />
                <p className="text-sm font-bold text-gray-500">No favorites yet. Start hearting your NFTs!</p>
              </div>
            ) : (
              <div className={`grid ${isLargeGrid ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-2' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'} gap-3 md:gap-6`}>
                {firebaseFavorites.filter(item => !searchQuery || (item.name && item.name.toLowerCase().includes(searchLower)) || (item.collection && item.collection.toLowerCase().includes(searchLower))).map((nft, i) => (
                  <div key={nft.identifier} onClick={() => handleNftClick(i, nft)}
                    onMouseDown={() => startLongPress(nft)}
                    onMouseUp={clearLongPress}
                    onMouseLeave={clearLongPress}
                    onTouchStart={(e) => startLongPress(nft, e)}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={clearLongPress}
                    className={`nft-card group relative cursor-pointer overflow-visible rounded-3xl bg-white dark:bg-[#1a1a1a] border transition-all hover:shadow-2xl hover:shadow-orange-500/10 active:scale-[0.98] ${openMenuId === i ? 'z-40' : 'z-0'} ${selectedNftIds.has(nft.identifier) ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-gray-100 dark:border-white/5'}`}>
                    <div className="aspect-square bg-gray-100 dark:bg-zinc-800/50 overflow-hidden rounded-t-3xl relative">
                      {selectedNftIds.has(nft.identifier) && (
                        <div className="absolute bottom-3 right-3 z-30 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white dark:border-[#1a1a1a] animate-in zoom-in-50 duration-200">
                          <Zap className="w-3 h-3 text-white fill-current" />
                        </div>
                      )}
                      {nft.type === 'SFT' && parseInt(nft.balance || '1') > 1 && (
                        <div className="absolute top-3 right-3 z-30 bg-orange-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-lg border-2 border-white dark:border-[#1a1a1a] animate-in zoom-in-50 duration-200">
                          {nft.balance} Assets
                        </div>
                      )}
                      <NftMedia
                        src={nft.imageUrl || `https://picsum.photos/seed/${nft.identifier}/400/400`}
                        alt={nft.name}
                        mimeType={nft.mimeType}
                        thumbnailFallback={nft.thumbnailUrl || undefined}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />

                      {renderCardOverlayActions(nft)}
                    </div>
                    <div className="p-4 md:p-5 flex items-start justify-between gap-2 overflow-visible relative">
                      <div className="overflow-hidden flex-grow">
                        <div className="flex items-center justify-between gap-2">
                          <h3 className="text-sm font-black dark:text-white text-gray-900 group-hover:text-orange-500 transition-colors truncate">{nft.name}</h3>
                          {renderCardGearButton(i, nft)}
                        </div>
                        <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase tracking-widest mt-1 truncate">{nft.collectionName}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      }
      return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button onClick={() => setActiveFolder(null)} className="p-3 rounded-2xl bg-gray-100 dark:bg-white/5 hover:bg-orange-500/10 hover:text-orange-500 transition-all border border-transparent dark:border-white/5 group"><ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" /></button>
              <div>
                <h2 className="text-2xl font-black text-orange-500">{activeFolder.name}</h2>
                <div className="flex flex-col space-y-1">
                  <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">{activeFolder.itemCount} items curated</p>
                  {activeFolder.description && (
                    <p className="text-xs text-gray-400 font-medium italic">{activeFolder.description}</p>
                  )}
                </div>
              </div>
            </div>
          </div>
          <div className={`grid ${isLargeGrid ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-2' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'} gap-3 md:gap-6`}>
            {(firebaseFolderContents[activeFolder.id] || []).filter(item => !searchQuery || (item.name && item.name.toLowerCase().includes(searchLower)) || (item.collection && item.collection.toLowerCase().includes(searchLower))).length === 0 ? (
              <div className="col-span-full text-center py-20 bg-gray-50 dark:bg-white/5 rounded-3xl border-2 border-dashed border-gray-200 dark:border-white/10">
                <Folder className="w-12 h-12 text-gray-300 dark:text-white/20 mx-auto mb-4" />
                <p className="text-sm font-bold text-gray-500">{searchQuery ? 'No items match your search.' : 'Folder is empty. Move items here!'}</p>
              </div>
            ) : (
              (firebaseFolderContents[activeFolder.id] || []).filter(item => !searchQuery || (item.name && item.name.toLowerCase().includes(searchLower)) || (item.collection && item.collection.toLowerCase().includes(searchLower))).map((nft, i) => (
                <div key={nft.identifier} onClick={() => handleNftClick(i, nft)}
                  onMouseDown={() => startLongPress(nft)}
                  onMouseUp={clearLongPress}
                  onMouseLeave={clearLongPress}
                  onTouchStart={(e) => startLongPress(nft, e)}
                  onTouchMove={handleTouchMove}
                  onTouchEnd={clearLongPress}
                  className={`nft-card group relative cursor-pointer overflow-visible rounded-3xl bg-white dark:bg-[#1a1a1a] border transition-all hover:shadow-2xl hover:shadow-orange-500/10 active:scale-[0.98] ${openMenuId === i ? 'z-40' : 'z-0'} ${selectedNftIds.has(nft.identifier) ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-gray-100 dark:border-white/5'}`}>
                  <div className="aspect-square bg-gray-100 dark:bg-zinc-800/50 overflow-hidden rounded-t-3xl relative">
                    {selectedNftIds.has(nft.identifier) && (
                      <div className="absolute bottom-3 right-3 z-30 w-6 h-6 bg-orange-500 rounded-full flex items-center justify-center shadow-lg border-2 border-white dark:border-[#1a1a1a] animate-in zoom-in-50 duration-200">
                        <Zap className="w-3 h-3 text-white fill-current" />
                      </div>
                    )}
                    {nft.type === 'SFT' && parseInt(nft.balance || '1') > 1 && (
                      <div className="absolute top-3 right-3 z-30 bg-orange-500 text-white text-[10px] font-black px-2.5 py-1 rounded-full shadow-lg border-2 border-white dark:border-[#1a1a1a] animate-in zoom-in-50 duration-200">
                        {nft.balance} Assets
                      </div>
                    )}
                    <NftMedia
                      src={nft.imageUrl || `https://picsum.photos/seed/${nft.identifier}/400/400`}
                      alt={nft.name}
                      mimeType={nft.mimeType}
                      thumbnailFallback={nft.thumbnailUrl || undefined}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                    />

                    {renderCardOverlayActions(nft)}
                  </div>
                  <div className="p-4 md:p-5 flex items-start justify-between gap-2 overflow-visible relative">
                    <div className="overflow-hidden">
                      <h3 className="text-sm font-black dark:text-white text-gray-900 group-hover:text-orange-500 transition-colors truncate">{nft.name}</h3>
                      <p className="text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase tracking-widest mt-1 truncate">{nft.collectionName}</p>
                    </div>
                    {renderCardGearButton(i, nft)}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      );
    }

    const floorMap = new Map<string, number>();
    for (const stat of portfolio.collectionStats) {
      floorMap.set(stat.collection, stat.floorEgld || 0);
    }

    const getFolderEgldValue = (folderId: string | number) => {
      const folderItems = folderId === 'favorites'
        ? firebaseFavorites
        : (firebaseFolderContents[folderId.toString()] || []);
      let total = 0;
      for (const item of folderItems) {
        const floor = floorMap.get(item.collection) || 0;
        const qty = parseInt(item.balance || '1', 10) || 1;
        total += floor * qty;
      }
      return total;
    };

    const getColorIndex = (color?: FolderLabelColorId) => {
      const idx = FOLDER_LABEL_COLORS.findIndex((c) => c.id === (color || 'orange'));
      return idx === -1 ? 0 : idx;
    };

    const sortedFolders = dynamicUserFolders
      .filter((folder) => !deferredSearchQuery || folder.name.toLowerCase().includes(searchLower))
      .slice()
      .sort((a, b) => {
        if (a.id === 'favorites') return -1;
        if (b.id === 'favorites') return 1;
        if (folderSortBy === 'AZ') {
          return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
        }
        if (folderSortBy === 'COLOR') {
          const diff = getColorIndex(a.labelColor) - getColorIndex(b.labelColor);
          if (diff !== 0) return diff;
          return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
        }
        if (folderSortBy === 'COUNT') {
          const diff = b.itemCount - a.itemCount;
          if (diff !== 0) return diff;
          return a.name.localeCompare(b.name, undefined, { sensitivity: 'base' });
        }
        if (folderSortBy === 'VALUE') {
          const diff = getFolderEgldValue(b.id) - getFolderEgldValue(a.id);
          if (diff !== 0) return diff;
          return b.itemCount - a.itemCount;
        }
        return 0;
      });

    return (
      <div className="space-y-6">
        {/* Folder Sort Control */}
        <div className="flex items-center justify-center sm:justify-end gap-2">
          <div className="relative inline-flex items-center">
            <select
              value={folderSortBy}
              onChange={(e) => {
                setFolderSortBy(e.target.value as 'DEFAULT' | 'AZ' | 'COLOR' | 'COUNT' | 'VALUE');
                haptics.trigger('selection');
              }}
              className="appearance-none h-9 pl-4 pr-9 rounded-full font-black text-[11px] bg-white dark:bg-[#1a1a1d] border border-gray-200/90 dark:border-white/10 text-gray-700 dark:text-gray-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 cursor-pointer hover:border-orange-500/50 transition-colors"
              aria-label="Sort folders"
            >
              <option value="DEFAULT" className="bg-white dark:bg-[#1a1a1a]">Sort: Default</option>
              <option value="AZ" className="bg-white dark:bg-[#1a1a1a]">Sort: A → Z</option>
              <option value="COLOR" className="bg-white dark:bg-[#1a1a1a]">Sort: Label Color</option>
              <option value="COUNT" className="bg-white dark:bg-[#1a1a1a]">Sort: Most Items</option>
              <option value="VALUE" className="bg-white dark:bg-[#1a1a1a]">Sort: EGLD Value</option>
            </select>
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 pointer-events-none absolute right-3.5"
            >
              <path d="m6 9 6 6 6-6" />
            </svg>
          </div>
          {folderSortBy !== 'DEFAULT' && (
            <button
              type="button"
              onClick={() => {
                setFolderSortBy('DEFAULT');
                haptics.trigger('selection');
              }}
              className="px-2.5 py-1 text-[10px] font-black text-red-500 hover:text-red-600 underline"
            >
              Reset
            </button>
          )}
        </div>

        <div className={`grid ${isLargeGrid ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-2' : 'grid-cols-2 md:grid-cols-3 lg:grid-cols-4'} gap-3 md:gap-6`}>
          <button
            onClick={() => {
              if (firebaseFolders.length >= maxFolders) {
                alert(`You've reached the limit of ${maxFolders} folders!${!hasProAccess ? ' Get a Bacon PASS license to unlock up to 50 folders.' : ''}`);
                return;
              }
              setIsCreateModalOpen(true);
            }}
            className={`group relative p-4 md:p-6 rounded-3xl bg-gray-50 dark:bg-[#0a0a0a]/20 border-2 border-dashed flex flex-col items-center justify-center space-y-3 md:space-y-4 transition-all h-full min-h-[220px] md:min-h-[280px] ${firebaseFolders.length >= maxFolders ? 'border-gray-300 dark:border-white/5 opacity-60 cursor-not-allowed' : 'border-gray-200 dark:border-white/10 hover:border-orange-500/50 hover:bg-orange-500/5'}`}
          >
            <div className={`w-12 h-12 md:w-16 md:h-16 rounded-full bg-white dark:bg-white/5 flex items-center justify-center shadow-lg transition-all ${firebaseFolders.length >= maxFolders ? '' : 'group-hover:scale-110 group-hover:bg-orange-500 group-hover:text-white'}`}>
              {firebaseFolders.length >= maxFolders ? <Lock className="w-6 h-6 md:w-8 md:h-8 text-gray-400" /> : <Plus className="w-6 h-6 md:w-8 md:h-8" />}
            </div>
            <div className="text-center px-2">
              <p className="text-xs md:text-sm font-black dark:text-white">{firebaseFolders.length >= maxFolders ? 'Folder Limit Reached' : 'Create New Folder'}</p>
              <p className="text-[9px] md:text-[10px] text-gray-500 font-bold uppercase tracking-widest leading-tight mt-1">{firebaseFolders.length >= maxFolders ? `Limit: ${maxFolders} folders` : 'Organize your collection'}</p>
            </div>
          </button>

          {sortedFolders.map((folder) => (
            <div
              key={folder.id}
              onClick={() => handleFolderClick(folder)}
              className={`group relative cursor-pointer overflow-visible p-0 pb-3 md:p-0 md:pb-4 rounded-3xl bg-white dark:bg-[#1a1a1a] border transition-all flex flex-col hover:shadow-2xl hover:shadow-orange-500/10 active:scale-[0.98] ${
                folder.id === 'favorites'
                  ? FOLDER_LABEL_COLORS[0].borderClass
                  : folder.labelColor
                    ? (FOLDER_LABEL_COLORS.find((c) => c.id === folder.labelColor)?.borderClass ?? 'border-gray-100 dark:border-white/5')
                    : 'border-gray-100 dark:border-white/5'
              } ${openFolderMenuId === folder.id ? 'z-40' : 'z-0'}`}
            >


              <div className="aspect-square bg-gray-50/50 dark:bg-zinc-800/20 rounded-3xl overflow-hidden relative p-2 md:p-4 mb-3 md:mb-4">
                {folder.previewImages.length > 0 ? (
                  folder.previewImages.slice(0, 3).reverse().map((img, idx, arr) => {
                    const isTop = idx === arr.length - 1;
                    const rotation = isTop ? 'rotate-0' : idx === 0 ? '-rotate-6' : 'rotate-6';
                    const scale = isTop ? 'scale-100' : idx === 0 ? 'scale-90' : 'scale-95';
                    const zIndex = isTop ? 'z-20' : idx === 0 ? 'z-0' : 'z-10';
                    const opacity = isTop ? 'opacity-100' : 'opacity-40 group-hover:opacity-60';

                    return (
                      <div key={idx} className={`absolute inset-2 rounded-3xl overflow-hidden transition-all duration-500 shadow-2xl ${rotation} ${scale} ${zIndex} ${opacity}`}>
                        <NftMedia
                          src={img.startsWith('http') ? img : `https://picsum.photos/seed/${img}/200/200`}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    );
                  })
                ) : (
                  <div className="absolute inset-2 rounded-3xl bg-gray-100/50 dark:bg-white/5 border-2 border-dashed border-gray-200 dark:border-white/10 flex items-center justify-center">
                    <Folder className="w-6 h-6 md:w-8 md:h-8 text-gray-300 dark:text-white/20" />
                  </div>
                )}
                {folder.itemCount > 0 && (
                  <div className={`absolute top-3 right-3 z-30 text-[9px] md:text-[10px] font-black px-2 py-0.5 md:px-2.5 md:py-1 rounded-full shadow-lg border-2 border-white dark:border-[#1a1a1a] transition-colors ${
                    (FOLDER_LABEL_COLORS.find((c) => c.id === folder.labelColor) ?? FOLDER_LABEL_COLORS[0]).badgeClass
                  }`}>
                    {folder.itemCount} Items
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 mt-auto w-full px-4 md:px-5">
                <div className="flex items-center space-x-2 md:space-x-3 min-w-0 flex-1">
                  <div className="w-6 h-6 md:w-8 md:h-8 flex-shrink-0 rounded-lg bg-gray-100 dark:bg-white/5 flex items-center justify-center group-hover:bg-orange-500 group-hover:text-white transition-colors">
                    {folder.id === 'favorites' ? <Heart className="w-3 h-3 md:w-3.5 md:h-3.5" /> : <Folder className="w-3 h-3 md:w-3.5 md:h-3.5" />}
                  </div>
                  <h3 className="text-[13px] md:text-sm font-black dark:text-white text-gray-900 group-hover:text-orange-500 transition-colors truncate">
                    {folder.name}
                  </h3>
                </div>

                {folder.id !== 'favorites' && (
                  <div
                    className="relative shrink-0"
                    onMouseDown={(e) => e.stopPropagation()}
                    onTouchStart={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={(e) => toggleFolderMenu(e, folder.id)}
                      className={`w-9 h-9 rounded-full inline-flex items-center justify-center backdrop-blur-md border transition-all active:scale-95 ${
                        openFolderMenuId === folder.id
                          ? 'bg-orange-500 border-orange-500 text-white shadow-lg shadow-orange-500/25'
                          : 'bg-gray-100/90 dark:bg-white/10 border-gray-200/90 dark:border-white/15 text-gray-600 dark:text-gray-300 hover:text-orange-500 hover:border-orange-500/40'
                      }`}
                      aria-label="Folder actions"
                    >
                      <Settings className={`w-4 h-4 transition-transform duration-500 ${openFolderMenuId === folder.id ? 'rotate-180' : 'group-hover:rotate-45'}`} />
                    </button>

                    {openFolderMenuId === folder.id && (() => {
                      const activeColorId: FolderLabelColorId = folder.labelColor || 'orange';
                      const handlePickColor = (e: React.MouseEvent, colorId: FolderLabelColorId) => {
                        e.stopPropagation();
                        if (!hasProAccess) {
                          setOpenFolderMenuId(null);
                          showToast('This feature is only for PRO users. Get a Bacon PASS license to unlock it!', 'error');
                          return;
                        }
                        haptics.trigger('selection');
                        void fbSetFolderLabelColor(folder.id.toString(), colorId);
                        setOpenFolderMenuId(null);
                      };

                      return mounted && window.innerWidth < 768 ? createPortal(
                        <>
                          <div className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm md:hidden animate-in fade-in duration-200" onClick={(e) => { e.stopPropagation(); setOpenFolderMenuId(null); }} />
                          <div ref={folderMenuRef} onClick={(e) => e.stopPropagation()} className="fixed bottom-0 left-0 right-0 z-[70] w-full animate-in slide-in-from-bottom-full duration-300">
                            <GlassCard blur={12} tint={0.8} className="w-full rounded-t-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))]">
                              <div className="w-12 h-1.5 bg-gray-300/60 dark:bg-white/20 rounded-full mx-auto mb-5 md:hidden" />

                              {/* PRO Folder Label Color Picker */}
                              <div className="px-4 py-3">
                                <div className="flex items-center justify-between mb-3">
                                  <span className="text-xs font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
                                    Label Color
                                  </span>
                                  {!hasProAccess && (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-500/15 text-orange-500 text-[9px] font-black uppercase tracking-wider">
                                      <Lock className="w-2.5 h-2.5" /> PRO
                                    </span>
                                  )}
                                </div>
                                <div className="grid grid-cols-4 gap-3 place-items-center">
                                  {FOLDER_LABEL_COLORS.map((color) => {
                                    const isSelected = activeColorId === color.id;
                                    return (
                                      <button
                                        key={color.id}
                                        type="button"
                                        onClick={(e) => handlePickColor(e, color.id)}
                                        title={hasProAccess ? color.label : `${color.label} (PRO)`}
                                        aria-label={`Set label color ${color.label}`}
                                        className={`w-10 h-10 rounded-full ${color.swatchClass} flex items-center justify-center shadow-md transition-all active:scale-90 ${
                                          isSelected ? 'ring-2 ring-offset-2 ring-offset-white dark:ring-offset-zinc-900 ring-gray-900 dark:ring-white scale-110' : 'opacity-85 hover:opacity-100'
                                        } ${!hasProAccess ? 'opacity-50' : ''}`}
                                      >
                                        {isSelected && <Check className={`w-4 h-4 ${color.checkClass} stroke-[3]`} />}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="h-[1px] bg-black/10 dark:bg-white/10 my-2" />
                              <button onClick={(e) => handleShareFolder(e, folder)} className="w-full flex items-center justify-between px-4 py-4 rounded-2xl text-sm font-bold text-gray-800 dark:text-gray-100 hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all">
                                <div className="flex items-center gap-4"><Share2 className="w-5 h-5 text-blue-500" /><span>Share</span></div>
                              </button>
                              <div className="h-[1px] bg-black/10 dark:bg-white/10 my-2" />
                              <button onClick={(e) => handleDeleteFolder(e, folder.id)} className="w-full flex items-center justify-between px-4 py-4 rounded-2xl text-sm font-bold text-red-500 hover:bg-red-500/10 active:scale-95 transition-all">
                                <div className="flex items-center gap-4"><Trash2 className="w-5 h-5" /><span>Delete</span></div>
                              </button>
                            </GlassCard>
                          </div>
                        </>,
                        document.body
                      ) : (
                        <div ref={folderMenuRef} onClick={(e) => e.stopPropagation()} className="absolute bottom-12 right-0 z-50 w-52 animate-in zoom-in-95 duration-200">
                          <GlassCard blur={12} tint={0.8} className="w-full rounded-2xl p-2">
                            {/* PRO Folder Label Color Picker */}
                            <div className="px-2 py-2">
                              <div className="flex items-center justify-between mb-2">
                                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400">
                                  Label Color
                                </span>
                                {!hasProAccess && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-orange-500/15 text-orange-500 text-[8px] font-black uppercase tracking-wider">
                                    <Lock className="w-2.5 h-2.5" /> PRO
                                  </span>
                                )}
                              </div>
                              <div className="grid grid-cols-4 gap-2 place-items-center">
                                {FOLDER_LABEL_COLORS.map((color) => {
                                  const isSelected = activeColorId === color.id;
                                  return (
                                    <button
                                      key={color.id}
                                      type="button"
                                      onClick={(e) => handlePickColor(e, color.id)}
                                      title={hasProAccess ? color.label : `${color.label} (PRO)`}
                                      aria-label={`Set label color ${color.label}`}
                                      className={`w-6 h-6 rounded-full ${color.swatchClass} flex items-center justify-center shadow transition-all hover:scale-110 active:scale-90 ${
                                        isSelected ? 'ring-2 ring-offset-1 ring-offset-white dark:ring-offset-zinc-900 ring-gray-900 dark:ring-white scale-110' : 'opacity-85 hover:opacity-100'
                                      } ${!hasProAccess ? 'opacity-50' : ''}`}
                                    >
                                      {isSelected && <Check className={`w-3 h-3 ${color.checkClass} stroke-[3]`} />}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            <div className="h-[1px] bg-black/10 dark:bg-white/10 my-1" />
                            <button onClick={(e) => handleShareFolder(e, folder)} className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-gray-800 dark:text-gray-100 hover:bg-black/5 dark:hover:bg-white/10 active:scale-95 transition-all">
                              <div className="flex items-center gap-2"><Share2 className="w-4 h-4 text-blue-500" /><span>Share</span></div>
                            </button>
                            <div className="h-[1px] bg-black/10 dark:bg-white/10 my-1" />
                            <button onClick={(e) => handleDeleteFolder(e, folder.id)} className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-red-500 hover:bg-red-500/10 active:scale-95 transition-all">
                              <div className="flex items-center gap-2"><Trash2 className="w-3.5 h-3.5" /><span>Delete</span></div>
                            </button>
                          </GlassCard>
                        </div>
                      );
                    })()}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className={`min-h-[100dvh] bg-gray-50 dark:bg-[#0c0c0e] transition-all duration-300 ${isSelectionMode || selectedNfts.length > 0 ? 'pb-60 md:pb-28' : ''}`}>

      {/* Header Section */}
      <div className="bg-gray-50/90 dark:bg-[#0c0c0e]/95 backdrop-blur-xl border-b border-gray-200 dark:border-white/5 pt-6 pb-4 w-full px-4">
        <div className="max-w-7xl mx-auto flex flex-col items-center justify-center gap-5 md:gap-6">

          {/* Portfolio Valuation & Floor Price Tracker Card (Hidden by default, shown when user clicks NFTs Value option in menu) */}
          {viewMode === 'Collectibles' && activeTab === 'Overview' && showValueCard && (
            <div className="w-full max-w-4xl mx-auto my-2 animate-in fade-in slide-in-from-top-4 duration-500">
              <PortfolioSummaryCard portfolio={portfolio} onClose={() => setShowValueCard(false)} />
            </div>
          )}

          <GlassTabs<ViewMode>
            aria-label="View mode"
            value={viewMode}
            onValueChange={(next) => {
              setViewMode(next);
              if (next === 'Collectibles') {
                setActiveTab('Overview');
                setActiveCollectionId(null);
              } else {
                setActiveFolder(null);
              }
              setSearchQuery('');
              haptics.trigger('selection');
            }}
            size="md"
            highlightClassName="bg-orange-500 shadow-lg shadow-orange-500/20"
            className="bg-gray-100/90 dark:bg-white/[0.06] border border-gray-200/90 dark:border-white/10 shadow-sm backdrop-blur-xl"
            options={[
              {
                value: 'Collectibles',
                icon: <LayoutDashboard className={`w-3.5 h-3.5 ${viewMode === 'Collectibles' ? 'text-white' : 'text-gray-600 dark:text-gray-400'}`} />,
                label: <span className={`text-xs font-black ${viewMode === 'Collectibles' ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>Collectibles</span>,
              },
              {
                value: 'Management',
                icon: <Folder className={`w-3.5 h-3.5 ${viewMode === 'Management' ? 'text-white' : 'text-gray-600 dark:text-gray-400'}`} />,
                label: <span className={`text-xs font-black ${viewMode === 'Management' ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>Management</span>,
              },
            ]}
          />

          <div className={`flex items-center justify-center w-full max-w-md transition-all duration-300 ${isSearchExpanded || searchQuery ? 'gap-0 md:gap-2.5' : 'gap-2.5'}`}>
            <div
              ref={searchContainerRef}
              onClick={() => {
                if (!isSearchExpanded) {
                  setIsSearchExpanded(true);
                  setTimeout(() => searchInputRef.current?.focus(), 50);
                }
              }}
              className={`relative flex items-center h-10 rounded-full bg-white dark:bg-[#1a1a1d] border shadow-sm transition-all duration-300 ease-out origin-left md:origin-right overflow-hidden ${
                isSearchExpanded || searchQuery
                  ? 'w-full max-w-[330px] md:w-64 md:max-w-none border-orange-500/50 ring-2 ring-orange-500/20 px-4 md:px-3.5 cursor-text'
                  : 'w-10 justify-center border-gray-200/90 dark:border-white/10 hover:border-orange-500/50 cursor-pointer shrink-0'
              }`}
              title={!isSearchExpanded && !searchQuery ? 'Search items' : undefined}
            >
              <Search
                className={`w-4 h-4 shrink-0 transition-colors duration-200 ${
                  isSearchExpanded || searchQuery
                    ? 'text-orange-500 mr-2'
                    : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
                }`}
              />
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search items..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSearchQuery('');
                    setIsSearchExpanded(false);
                    searchInputRef.current?.blur();
                  }
                }}
                onBlur={() => {
                  if (!searchQuery.trim()) {
                    setIsSearchExpanded(false);
                  }
                }}
                className={`bg-transparent text-sm font-bold focus:outline-none dark:text-white transition-all duration-300 ${
                  isSearchExpanded || searchQuery
                    ? 'w-full opacity-100 pr-5'
                    : 'w-0 opacity-0 pointer-events-none p-0'
                }`}
              />
              {(isSearchExpanded || searchQuery) && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSearchQuery('');
                    setIsSearchExpanded(false);
                  }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Sibling Toolbar Controls (smoothly slide & fade out on mobile while search is active) */}
            <div
              className={`flex items-center gap-2.5 transition-all duration-300 ease-out origin-right ${
                isSearchExpanded || searchQuery
                  ? 'max-w-0 opacity-0 scale-90 translate-x-4 pointer-events-none overflow-hidden md:max-w-[320px] md:opacity-100 md:scale-100 md:translate-x-0 md:pointer-events-auto md:overflow-visible'
                  : 'max-w-[320px] opacity-100 scale-100 translate-x-0 overflow-visible'
              }`}
            >
            {/* Grid Layout Toggle (Liquid Glass Lens) */}
            <GlassTabs<'compact' | 'large'>
              aria-label="Grid layout"
              value={isLargeGrid ? 'large' : 'compact'}
              onValueChange={(next) => {
                setIsLargeGrid(next === 'large');
                haptics.trigger('selection');
              }}
              size="md"
              highlightClassName="bg-orange-500 shadow-md shadow-orange-500/20"
              className="h-10 bg-gray-100/90 dark:bg-white/[0.06] border border-gray-200/90 dark:border-white/10 shadow-sm shrink-0"
              options={[
                {
                  value: 'compact',
                  label: '',
                  'aria-label': 'Compact Grid',
                  icon: <LayoutGrid className={`w-4 h-4 ${!isLargeGrid ? 'text-white' : 'text-gray-600 dark:text-gray-400'}`} />,
                },
                {
                  value: 'large',
                  label: '',
                  'aria-label': 'Large Grid',
                  icon: <Square className={`w-4 h-4 ${isLargeGrid ? 'text-white' : 'text-gray-600 dark:text-gray-400'}`} />,
                },
              ]}
            />

            {/* Multi-Select Toggle Button (Liquid Glass) */}
            <GlassButton
              material="tinted"
              size="md"
              onClick={() => {
                if (isSelectionMode || selectedNfts.length > 0) {
                  cancelSelection();
                } else {
                  setIsSelectionMode(true);
                }
                haptics.trigger('selection');
              }}
              className={`w-10 h-10 !px-0 shrink-0 border transition-colors ${
                isSelectionMode || selectedNfts.length > 0
                  ? 'bg-orange-500 border-orange-500 text-white shadow-md shadow-orange-500/20'
                  : 'bg-white dark:bg-[#1a1a1d] border-gray-200/90 dark:border-white/10 text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
              title={isSelectionMode || selectedNfts.length > 0 ? "Cancel Multi-Select" : "Enable Multi-Select"}
              aria-label={isSelectionMode || selectedNfts.length > 0 ? "Cancel Multi-Select" : "Enable Multi-Select"}
            >
              <CheckSquare className="w-4 h-4" />
            </GlassButton>

            {/* Toggle Portfolio Value Card Button (Liquid Glass) */}
            <GlassButton
              material="tinted"
              size="md"
              onClick={() => {
                setShowValueCard(!showValueCard);
                haptics.trigger('selection');
              }}
              className={`w-10 h-10 !px-0 shrink-0 border transition-colors ${
                showValueCard
                  ? 'bg-orange-500 border-orange-500 text-white shadow-md shadow-orange-500/20'
                  : 'bg-white dark:bg-[#1a1a1d] border-gray-200/90 dark:border-white/10 text-orange-500'
              }`}
              title={showValueCard ? "Hide Portfolio Value" : "Show Portfolio Value"}
              aria-label={showValueCard ? "Hide Portfolio Value" : "Show Portfolio Value"}
            >
              <TrendingUp className={`w-4 h-4 ${showValueCard ? 'text-white' : 'text-orange-500'}`} />
            </GlassButton>

            {/* Mobile Filter Sheet Trigger */}
            {viewMode === 'Collectibles' && activeTab !== 'Listed' && (
              <div className="relative md:hidden shrink-0">
                <GlassButton
                  size="md"
                  material="tinted"
                  pull={false}
                  onClick={() => {
                    setIsMobileFilterOpen(true);
                    haptics.trigger('selection');
                  }}
                  className={`w-10 h-10 !px-0 shrink-0 border transition-colors ${
                    filterType !== 'ALL' || sortBy !== 'DEFAULT' || selectedCollectionFilter
                      ? 'bg-orange-500 border-orange-500 text-white shadow-md shadow-orange-500/20'
                      : 'bg-white dark:bg-[#1a1a1d] border-gray-200/90 dark:border-white/10 text-gray-700 dark:text-gray-200'
                  }`}
                  title="Filters & Sort"
                  aria-label="Open filters"
                >
                  <Filter className="w-4 h-4" />
                </GlassButton>
                {(filterType !== 'ALL' || sortBy !== 'DEFAULT' || selectedCollectionFilter) && (
                  <span className="pointer-events-none absolute -top-1 -right-1 w-4 h-4 rounded-full bg-white dark:bg-zinc-900 border border-orange-500 text-orange-500 text-[9px] font-black flex items-center justify-center shadow">
                    {(filterType !== 'ALL' ? 1 : 0) + (sortBy !== 'DEFAULT' ? 1 : 0) + (selectedCollectionFilter ? 1 : 0)}
                  </span>
                )}
              </div>
            )}
            </div>
          </div>

          {/* Desktop Advanced Filter Toolbar (hidden on mobile -> replaced by Bottom Sheet) */}
          {viewMode === 'Collectibles' && activeTab !== 'Listed' && (
            <div className="hidden md:flex flex-col items-center gap-3 w-full max-w-2xl mx-auto pt-1 animate-in fade-in duration-300">
              <div className="flex items-center justify-center gap-2 flex-wrap text-xs">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-500 dark:text-gray-400 mr-1 flex items-center gap-1">
                  <Filter className="w-3 h-3 text-orange-500" /> Filter:
                </span>
                <GlassTabs<'ALL' | 'NFT' | 'SFT'>
                  aria-label="Filter asset type"
                  value={filterType}
                  onValueChange={(t) => {
                    setFilterType(t);
                    haptics.trigger('selection');
                  }}
                  size="sm"
                  highlightClassName="bg-orange-500 shadow-md shadow-orange-500/20"
                  className="bg-gray-100/90 dark:bg-white/[0.06] border border-gray-200/90 dark:border-white/10"
                  options={[
                    { value: 'ALL', label: <span className={`font-black text-[11px] ${filterType === 'ALL' ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>All Types</span> },
                    { value: 'NFT', label: <span className={`font-black text-[11px] ${filterType === 'NFT' ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>NFTs</span> },
                    { value: 'SFT', label: <span className={`font-black text-[11px] ${filterType === 'SFT' ? 'text-white' : 'text-gray-700 dark:text-gray-300'}`}>SFTs</span> },
                  ]}
                />

                <div className="hidden md:block h-4 w-px bg-gray-200 dark:bg-white/10 mx-1" />

                <div className="relative inline-flex items-center">
                  <select
                    value={sortBy}
                    onChange={(e) => {
                      setSortBy(e.target.value as 'DEFAULT' | 'AZ' | 'COUNT' | 'FLOOR' | 'RAREST');
                      haptics.trigger('selection');
                    }}
                    className="appearance-none h-9 pl-4 pr-9 rounded-full font-black text-[11px] bg-white dark:bg-[#1a1a1d] border border-gray-200/90 dark:border-white/10 text-gray-700 dark:text-gray-200 shadow-sm focus:outline-none focus:ring-2 focus:ring-orange-500/40 cursor-pointer hover:border-orange-500/50 transition-colors"
                    aria-label="Sort collectibles"
                  >
                    <option value="DEFAULT" className="bg-white dark:bg-[#1a1a1a]">Sort: Default</option>
                    <option value="AZ" className="bg-white dark:bg-[#1a1a1a]">Sort: A → Z</option>
                    <option value="COUNT" className="bg-white dark:bg-[#1a1a1a]">Sort: Most Owned</option>
                    <option value="FLOOR" className="bg-white dark:bg-[#1a1a1a]">Sort: Highest Floor</option>
                    <option value="RAREST" className="bg-white dark:bg-[#1a1a1a]">Sort: Rarest</option>
                  </select>
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 pointer-events-none absolute right-3.5"
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </div>

                {(filterType !== 'ALL' || selectedCollectionFilter || sortBy !== 'DEFAULT') && (
                  <button
                    onClick={() => {
                      setFilterType('ALL');
                      setSortBy('DEFAULT');
                      setSelectedCollectionFilter(null);
                      haptics.trigger('selection');
                    }}
                    className="px-2.5 py-1 text-[10px] font-black text-red-500 hover:text-red-600 underline"
                  >
                    Reset Filters
                  </button>
                )}
              </div>

              {/* Collection Pills Bar */}
              {availableCollections.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide no-scrollbar w-full px-2 py-1">
                  <button
                    onClick={() => {
                      setSelectedCollectionFilter(null);
                      haptics.trigger('selection');
                    }}
                    className={`px-3 py-1.5 rounded-full font-black text-[10px] uppercase tracking-wider whitespace-nowrap shrink-0 transition-all border ${
                      selectedCollectionFilter === null
                        ? 'bg-gray-900 border-gray-900 text-white dark:bg-white dark:border-white dark:text-black shadow-sm'
                        : 'bg-white dark:bg-white/5 text-gray-700 dark:text-gray-300 border-gray-200/90 dark:border-white/10 hover:border-orange-500/40 hover:text-gray-900 dark:hover:text-white shadow-sm'
                    }`}
                  >
                    All Collections
                  </button>
                  {availableCollections.map((col) => {
                    const isActive = selectedCollectionFilter === col.id;
                    return (
                      <button
                        key={col.id}
                        onClick={() => {
                          setSelectedCollectionFilter(isActive ? null : col.id);
                          haptics.trigger('selection');
                        }}
                        className={`px-3 py-1.5 rounded-full font-black text-[10px] whitespace-nowrap shrink-0 flex items-center gap-1.5 transition-all border ${
                          isActive
                            ? 'bg-orange-500 border-orange-500 text-white shadow-sm'
                            : 'bg-white dark:bg-white/5 text-gray-700 dark:text-gray-300 border-gray-200/90 dark:border-white/10 hover:border-orange-500/40 hover:text-gray-900 dark:hover:text-white shadow-sm'
                        }`}
                      >
                        <span>{col.name}</span>
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[9px] font-black leading-none ${
                            isActive
                              ? 'bg-black/20 text-white'
                              : 'bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300'
                          }`}
                        >
                          {col.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Horizontal Tabs (Liquid Glass) */}
          {viewMode === 'Collectibles' && (
            <div
              className="w-full overflow-x-auto overflow-y-hidden scrollbar-hide no-scrollbar py-1.5 px-2"
              style={{ touchAction: 'pan-x', WebkitOverflowScrolling: 'touch' }}
            >
              <div className="w-fit mx-auto">
                <GlassTabs<string>
                  aria-label="Collectibles sections"
                  value={activeTab}
                  onValueChange={(next) => {
                    setActiveTab(next);
                    setActiveCollectionId(null);
                    haptics.trigger('selection');
                  }}
                  size="md"
                  highlightClassName="bg-orange-500 shadow-md shadow-orange-500/20"
                  className="bg-gray-100/90 dark:bg-white/[0.06] border border-gray-200/90 dark:border-white/10 shadow-sm [&_[role=radio]]:px-2.5 sm:[&_[role=radio]]:px-3.5"
                  options={tabs.map((tab) => ({
                    value: tab.id,
                    label: (
                      <span className={`text-xs sm:text-sm font-black transition-colors ${activeTab === tab.id ? 'text-white' : 'text-gray-700 dark:text-gray-300 hover:text-orange-500'}`}>
                        {tab.label}
                      </span>
                    ),
                  }))}
                />
              </div>
            </div>
          )}

        </div>
      </div>

      {/* Main Dynamic Content Area */}
      <div className="max-w-7xl mx-auto px-4 py-8 md:py-12 space-y-12">
        {viewMode === 'Collectibles' ? (
          <div className="space-y-10">
            {renderCollectibles()}
          </div>
        ) : (
          renderManagementView()
        )}
      </div>

      {/* NFT Detail Modal (Liquid Glass) */}
      <NftDetailModal
        selectedItem={selectedItem}
        itemFloorPrice={itemFloorPrice}
        onClose={() => setSelectedItem(null)}
        onDownload={handleDownload}
        onOpenBurn={openBurnModal}
        onOpenSend={openSendModal}
        onOpenSell={openSellModal}
        onWithdrawListing={(target) => {
          void _handleWithdrawListing(target.auctionId, target.displayName, () => {
            handleWithdrawSuccess(target);
          });
        }}
        onOpenChangePrice={(target) => {
          setListingToChangePrice(target);
          setIsChangePriceModalOpen(true);
        }}
      />

            {/* Asset Send Modal */}
      <AssetSendModal
        isOpen={isSendModalOpen}
        onClose={() => setIsSendModalOpen(false)}
        nftToSend={nftToSend}
        recipient={recipient}
        setRecipient={setRecipient}
        sendQuantity={sendQuantity}
        setSendQuantity={setSendQuantity}
        onSend={handleSendNft}
      />

      {/* Sell Modal */}
      <SellModal
        isOpen={isSellModalOpen}
        onClose={() => setIsSellModalOpen(false)}
        nftToSell={nftToSell}
        sellPrice={sellPrice}
        setSellPrice={setSellPrice}
        sellQuantity={sellQuantity}
        setSellQuantity={setSellQuantity}
        selectedPaymentToken={selectedPaymentToken}
        setSelectedPaymentToken={setSelectedPaymentToken}
        onSell={handleSellNft}
        paymentTokens={ooxPaymentTokens}
      />

      {/* Mobile Filter Bottom Sheet */}
      <MobileFilterSheet
        isOpen={isMobileFilterOpen}
        onClose={() => setIsMobileFilterOpen(false)}
        filterType={filterType}
        setFilterType={(t) => {
          setFilterType(t);
          haptics.trigger('selection');
        }}
        sortBy={sortBy}
        setSortBy={(s) => {
          setSortBy(s);
          haptics.trigger('selection');
        }}
        selectedCollectionFilter={selectedCollectionFilter}
        setSelectedCollectionFilter={(c) => {
          setSelectedCollectionFilter(c);
          haptics.trigger('selection');
        }}
        availableCollections={availableCollections}
        onReset={() => {
          setFilterType('ALL');
          setSortBy('DEFAULT');
          setSelectedCollectionFilter(null);
          haptics.trigger('selection');
        }}
      />

      {/* Change Price Modal (OOX Listed) */}
      <ChangePriceModal
        isOpen={isChangePriceModalOpen}
        onClose={() => {
          setIsChangePriceModalOpen(false);
          setListingToChangePrice(null);
        }}
        listing={listingToChangePrice}
        paymentTokens={ooxPaymentTokens}
        onConfirm={({ newPrice, newBuyNowPrice, paymentToken }) => {
          if (!listingToChangePrice) return;
          const target = listingToChangePrice;
          void _handleChangeListingPrice(
            {
              auctionId: target.auctionId,
              assetName: target.displayName,
              isAuction: target.priceType !== 'fixed',
              newPrice,
              newBuyNowPrice,
              paymentToken,
            },
            (updated) => {
              ooxListings.updateListingPriceOptimistic(target.auctionId, updated);
              setIsChangePriceModalOpen(false);
              setListingToChangePrice(null);
              showToast(`Price updated for ${target.displayName}`, 'success');
            }
          );
        }}
      />

      {/* Move Modal */}
      <MoveModal
        isOpen={isMoveModalOpen}
        onClose={() => { setIsMoveModalOpen(false); setNftToMove(null); }}
        firebaseFolders={firebaseFolders}
        maxFolders={maxFolders}
        isSelectionMode={isSelectionMode}
        handleMoveMultipleNfts={handleMoveMultipleNfts}
        handleMoveNft={handleMoveNft}
        setIsCreateModalOpen={setIsCreateModalOpen}
      />

      {!isAnyModalOpen && (
        <MultiSelectFloatingBar
          selectedNfts={selectedNfts}
          activeFolder={activeFolder}
          cancelSelection={cancelSelection}
          onOpenMultiSell={() => setIsMultiSellModalOpen(true)}
          onOpenMultiSend={() => setIsMultiSendModalOpen(true)}
          onOpenMoveModal={() => setIsMoveModalOpen(true)}
          onOpenMultiBurn={() => setIsMultiBurnModalOpen(true)}
          onOpenRemoveConfirmation={() => setIsRemoveConfirmationOpen(true)}
        />
      )}


      {/* Multi-Sell Modal (OOX Marketplace Listing) */}
      <MultiSellModal
        isOpen={isMultiSellModalOpen}
        onClose={() => setIsMultiSellModalOpen(false)}
        selectedNfts={selectedNfts}
        selectedPaymentToken={selectedPaymentToken}
        setSelectedPaymentToken={setSelectedPaymentToken}
        paymentTokens={ooxPaymentTokens}
        onSellMultiple={async (items, paymentToken) => {
          await _handleSellMultipleNfts(items, paymentToken, () => {
            setSelectedNfts([]);
            setIsSelectionMode(false);
          });
        }}
      />

      {/* Multi-Send Modal (Batch Transfer) */}
      <MultiSendModal
        isOpen={isMultiSendModalOpen}
        onClose={() => setIsMultiSendModalOpen(false)}
        selectedNfts={selectedNfts}
        onSendMultiple={async (items, recipient) => {
          await _handleSendMultipleNfts(items, recipient, () => {
            setSelectedNfts([]);
            setIsSelectionMode(false);
          });
        }}
      />

      {/* Multi-Burn Modal (Batch Destruction) */}
      <MultiBurnModal
        isOpen={isMultiBurnModalOpen}
        onClose={() => setIsMultiBurnModalOpen(false)}
        selectedNfts={selectedNfts}
        onBurnMultiple={async (items) => {
          await _handleBurnMultipleNfts(items, () => {
            setSelectedNfts([]);
            setIsSelectionMode(false);
          });
        }}
      />

      {/* Remove Confirmation Modal */}
      <RemoveConfirmationModal
        isOpen={isRemoveConfirmationOpen}
        onClose={() => setIsRemoveConfirmationOpen(false)}
        selectedCount={selectedNfts.length}
        onConfirm={handleRemoveMultipleNfts}
      />

      {/* Create Folder Modal */}
      <CreateFolderModal
        isOpen={isCreateModalOpen}
        onClose={() => { setIsCreateModalOpen(false); setNftToMove(null); }}
        folderTitle={folderTitle}
        setFolderTitle={setFolderTitle}
        folderDesc={folderDesc}
        setFolderDesc={setFolderDesc}
        handleCreateFolder={handleCreateFolder}
      />

      {/* Share Folder Modal */}
      <ShareFolderModal
        isOpen={isShareModalOpen}
        onClose={() => { setIsShareModalOpen(false); setFolderToShare(null); }}
        folderToShare={folderToShare}
        accountInfo={accountInfo}
        walletAddress={walletAddress}
        shareLinkCopied={shareLinkCopied}
        setShareLinkCopied={setShareLinkCopied}
      />
      <BurnModal
        isOpen={isBurnModalOpen}
        onClose={() => setIsBurnModalOpen(false)}
        nftToBurn={nftToBurn}
        burnQuantity={burnQuantity}
        setBurnQuantity={setBurnQuantity}
        onConfirmBurn={handleBurnNft}
      />

      {/* Custom Delete Folder Confirmation Modal (Liquid Glass) */}
      {folderToDelete && (
        <div className="fixed inset-0 z-[260] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-xl" onClick={() => setFolderToDelete(null)} />
          <GlassCard blur={12} tint={0.78} className="relative w-full max-w-sm rounded-3xl p-6 space-y-5 text-center animate-in zoom-in-95 duration-200">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto">
              <Trash2 className="w-6 h-6 text-red-500" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-lg font-black dark:text-white">Delete Folder?</h3>
              <p className="text-xs font-medium text-gray-500 dark:text-gray-400 leading-relaxed">
                Are you sure you want to delete this folder? All NFTs inside will remain safely in your wallet.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <GlassButton
                material="clear"
                size="md"
                onClick={() => setFolderToDelete(null)}
                className="w-full rounded-xl font-black text-xs"
              >
                Cancel
              </GlassButton>
              <GlassButton
                material="tinted"
                size="md"
                onClick={confirmDeleteFolder}
                className="w-full rounded-xl font-black text-xs bg-red-500 text-white shadow-lg shadow-red-500/20"
              >
                Delete Folder
              </GlassButton>
            </div>
          </GlassCard>
        </div>
      )}

      {/* Custom Toast Notice */}
      {toastNotice && (
        <div className="fixed top-24 left-1/2 -translate-x-1/2 z-[300] px-5 py-3 rounded-2xl shadow-2xl border backdrop-blur-xl flex items-center gap-2.5 text-xs font-black animate-in fade-in slide-in-from-top-4 duration-300 bg-[#151518]/95 text-white border-white/15">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              toastNotice.type === 'error'
                ? 'bg-red-500'
                : toastNotice.type === 'success'
                  ? 'bg-green-500'
                  : 'bg-orange-500'
            }`}
          />
          <span>{toastNotice.message}</span>
        </div>
      )}
    </div>
  );
};

export default TabSystem;

