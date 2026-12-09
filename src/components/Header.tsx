
'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Sun, Moon, LogIn, LogOut, User, ChevronDown, Wrench, Wallet2, Coins, Crown, TrendingUp, X, BadgeCheck, Vault } from 'lucide-react';
import { useGetAccountInfo } from '@/lib';
import { useOnxBalance, useAccountNfts } from '@/helpers';
import { useFirebaseFolders } from '@/hooks/useFirebaseFolders';
import { usePortfolioTracker } from '@/hooks/usePortfolioTracker';
import BigNumber from 'bignumber.js';
import { GlassCard, GlassButton } from '@/components/liquid-glass';

interface HeaderProps {
  isDarkMode: boolean;
  toggleTheme: () => void;
  isLoggedIn: boolean;
  onLogin: () => void;
  onLogout: () => void;
  onNavigate: (page: 'home' | 'tools' | 'license' | 'vault') => void;
  currentPage: 'home' | 'tools' | 'license' | 'vault';
  isFullVersion?: boolean;
}

const Header: React.FC<HeaderProps> = ({
  isDarkMode,
  toggleTheme,
  isLoggedIn,
  onLogin,
  onLogout,
  onNavigate,
  currentPage,
  isFullVersion
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const drawerRef = useRef<HTMLDivElement>(null);

  const { balance: onxBalance } = useOnxBalance();
  const account = useGetAccountInfo()?.account;
  const address = account?.address;
  const balances = account?.balance
    ? BigNumber(account.balance).dividedBy(1e18).toFixed(2)
    : '0.00';
  const username = account?.username || 'User';

  // NFT portfolio value (shared persistent tracker)
  const { items: nfts } = useAccountNfts({ address, enabled: isLoggedIn });
  const { totalEgld: nftsValue, isLoading: nftsValueLoading } = usePortfolioTracker(nfts);
  const { preferences } = useFirebaseFolders(address);
  const avatarUrl = preferences?.avatarUrl;

  const [isHeaderVisible, setIsHeaderVisible] = useState(true);

  // Hide header on scroll down, show only when at top of page (scrollY <= 15)
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      if (currentScrollY <= 15) {
        setIsHeaderVisible(true);
      } else {
        setIsHeaderVisible(false);
      }
    };

    handleScroll();

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close dropdown on outside click (desktop only)
  useEffect(() => {
    const closeMenu = (e: MouseEvent) => {
      // If clicking inside the desktop trigger/dropdown container, let it handle its own logic
      if (menuRef.current && menuRef.current.contains(e.target as Node)) return;

      // If clicking inside the mobile drawer, let it handle its own logic
      if (drawerRef.current && drawerRef.current.contains(e.target as Node)) return;

      setIsMenuOpen(false);
    };
    document.addEventListener('mousedown', closeMenu);
    return () => document.removeEventListener('mousedown', closeMenu);
  }, []);

  // Lock body scroll when drawer is open on mobile
  useEffect(() => {
    if (isMenuOpen) {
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
  }, [isMenuOpen]);

  const handleNavigate = (page: 'home' | 'tools' | 'license' | 'vault') => {
    onNavigate(page);
    setIsMenuOpen(false);
  };

  const handleCookToggle = () => {
    const target = currentPage === 'tools' ? 'home' : 'tools';
    handleNavigate(target);
  };

  // Shared menu content — called as a render function (not a React component)
  // to avoid React unmounting/remounting it on every parent re-render, which
  // can cause lost event handlers especially on mobile/iOS.
  const renderMenuContent = () => (
    <>
      {/* Profile header */}
      <div className="px-4 py-4 border-b border-slate-100 dark:border-white/5 mb-2">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-orange to-brand-yellow flex items-center justify-center flex-shrink-0 shadow-lg shadow-brand-orange/20 overflow-hidden relative">
            {avatarUrl ? (
              <img src={avatarUrl} alt="User Avatar" className="w-full h-full object-cover" />
            ) : (
              <User className="w-5 h-5 text-black" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-sm font-black text-slate-900 dark:text-white truncate">{username}</div>
            {isFullVersion && (
              <div className="inline-flex items-center gap-1 mt-0.5 px-2 py-0.5 rounded-md bg-gradient-to-r from-brand-orange to-brand-yellow shadow-sm">
                <Crown className="w-3 h-3 text-black fill-black" />
                <span className="text-[9px] font-black uppercase text-black tracking-widest leading-none mt-px">Premium User</span>
              </div>
            )}
          </div>
          <button
            onClick={() => setIsMenuOpen(false)}
            className="md:hidden p-2 rounded-xl bg-slate-100 dark:bg-white/5 text-slate-500 hover:text-slate-900 dark:hover:text-white active:scale-90 transition-all flex-shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Assets */}
      <div className="px-4 py-1 text-[10px] font-black uppercase text-slate-400 tracking-widest">Assets</div>
      <div className="space-y-1 mb-2 px-2">
        <div className="flex items-center justify-between px-3 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-transparent dark:border-white/5">
          <div className="flex items-center space-x-2">
            <Wallet2 className="w-4 h-4 text-brand-orange" />
            <span className="text-xs font-bold">EGLD</span>
          </div>
          <span className="text-sm font-black text-slate-900 dark:text-white">{balances}</span>
        </div>
        <div className="flex items-center justify-between px-3 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-transparent dark:border-white/5">
          <div className="flex items-center space-x-2">
            <Coins className="w-4 h-4 text-brand-yellow" />
            <span className="text-xs font-bold">ONX</span>
          </div>
          <span className="text-sm font-black text-slate-900 dark:text-white">
            {BigNumber(onxBalance).toFormat(0)}
          </span>
        </div>
        <div 
          onClick={() => {
            if (currentPage !== 'home') onNavigate('home');
            window.dispatchEvent(new CustomEvent('toggle-nfts-value-card', { detail: { show: true } }));
            setIsMenuOpen(false);
          }}
          className="flex items-center justify-between px-3 py-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-transparent dark:border-white/5 hover:border-orange-500/30 hover:bg-orange-500/5 cursor-pointer transition-all active:scale-[0.98] group"
          title="Click to view detailed NFT Portfolio Value"
        >
          <div className="flex items-center space-x-2">
            <TrendingUp className="w-4 h-4 text-green-500 group-hover:scale-110 transition-transform" />
            <span className="text-xs font-bold group-hover:text-brand-orange transition-colors">NFTs Value</span>
          </div>
          <span className="text-sm font-black text-slate-900 dark:text-white">
            {nftsValueLoading
              ? <span className="inline-block w-16 h-4 bg-slate-200 dark:bg-white/10 rounded animate-pulse" />
              : <>{nftsValue.toFixed(2)} <span className="text-[10px] text-slate-400 font-bold">EGLD</span></>}
          </span>
        </div>
      </div>

      <div className="h-px bg-slate-100 dark:bg-white/5 my-1" />

      {/* BOOX Vault navigation */}
      <button
        onClick={() => handleNavigate('vault')}
        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-bold transition-all active:scale-[0.98] ${currentPage === 'vault'
          ? 'text-brand-orange bg-brand-orange/5 dark:bg-brand-orange/10'
          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5'
          }`}
      >
        <Vault className={`w-4 h-4 ${currentPage === 'vault' ? 'text-brand-orange' : 'text-slate-500 dark:text-slate-400'}`} />
        <span>BOOX Vault</span>
        {currentPage === 'vault' && (
          <span className="ml-auto text-[10px] font-black uppercase tracking-widest text-brand-orange bg-brand-orange/10 px-2 py-1 rounded-md">Open</span>
        )}
      </button>

      {/* Tools navigation */}
      <button
        onClick={handleCookToggle}
        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-bold transition-all active:scale-[0.98] ${currentPage === 'tools'
          ? 'text-brand-orange bg-brand-orange/5 dark:bg-brand-orange/10'
          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5'
          }`}
      >
        <Wrench className={`w-4 h-4 ${currentPage === 'tools' ? 'text-brand-orange' : 'text-slate-500 dark:text-slate-400'}`} />
        <span>{currentPage === 'tools' ? 'Back to Wallet' : "Let's Cook"}</span>
        {currentPage === 'tools' && (
          <span className="ml-auto text-[10px] font-black uppercase tracking-widest text-brand-orange bg-brand-orange/10 px-2 py-1 rounded-md">Active</span>
        )}
      </button>

      <button
        onClick={() => handleNavigate('license')}
        className={`w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-bold transition-all active:scale-[0.98] ${currentPage === 'license'
          ? 'text-brand-orange bg-brand-orange/5 dark:bg-brand-orange/10'
          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5'
          }`}
      >
        <BadgeCheck className={`w-4 h-4 ${currentPage === 'license' ? 'text-brand-orange' : 'text-slate-500 dark:text-slate-400'}`} />
        <span>License</span>
        {currentPage === 'license' && (
          <span className="ml-auto text-[10px] font-black uppercase tracking-widest text-brand-orange bg-brand-orange/10 px-2 py-1 rounded-md">View</span>
        )}
      </button>

      <div className="h-px bg-slate-100 dark:bg-white/5 my-1" />

      {/* Theme toggle */}
      <button
        onClick={toggleTheme}
        className="w-full flex items-center justify-between px-4 py-3 rounded-xl text-sm font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-white/5 active:scale-[0.98] transition-all"
      >
        <div className="flex items-center space-x-3">
          {isDarkMode ? <Sun className="w-4 h-4 text-brand-yellow" /> : <Moon className="w-4 h-4 text-slate-500" />}
          <span>Theme</span>
        </div>
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-white/5 px-2 py-1 rounded-md">
          {isDarkMode ? 'Dark' : 'Light'}
        </span>
      </button>

      <div className="h-px bg-slate-100 dark:bg-white/5 my-1" />

      {/* Logout */}
      <button
        onClick={() => { onLogout(); setIsMenuOpen(false); }}
        className="w-full flex items-center space-x-3 px-4 py-3 rounded-xl text-sm font-bold text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 active:scale-[0.98] transition-all"
      >
        <LogOut className="w-4 h-4" /> <span>Logout</span>
      </button>
    </>
  );

  return (
    <>
      <header className={`fixed top-0 left-0 w-full z-[100] h-20 border-b border-slate-200 dark:border-white/5 bg-white/70 dark:bg-[#0a0a0a]/80 backdrop-blur-xl transition-transform duration-300 ease-in-out ${isHeaderVisible || isMenuOpen ? 'translate-y-0' : '-translate-y-full'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-full flex items-center justify-between">

          <div
            onClick={() => onNavigate('home')}
            className="flex items-center space-x-3 cursor-pointer group"
          >
            <div className="relative w-10 h-10 group-hover:scale-110 transition-transform shadow-lg shadow-brand-orange/20 rounded-xl">
              <div className="absolute -inset-1 bg-gradient-to-tr from-brand-orange to-brand-yellow rounded-[0.85rem] opacity-30 blur-md group-hover:opacity-50 transition-opacity" />
              <img
                src="/bacon-icon.png"
                alt="Bacon Logo"
                className="relative w-full h-full object-cover rounded-xl"
              />
            </div>
            <span className="text-2xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-slate-400">
              Bacon
            </span>
          </div>

          <div className="flex items-center space-x-3 md:space-x-4">
            {!isLoggedIn && (
              <button
                onClick={toggleTheme}
                className="p-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-white/5 hover:bg-slate-100 dark:hover:bg-white/10 transition-all active:scale-95"
                aria-label="Toggle Mode"
              >
                {isDarkMode ? <Sun className="w-5 h-5 text-brand-yellow" /> : <Moon className="w-5 h-5 text-slate-600" />}
              </button>
            )}

            {!isLoggedIn ? (
              <GlassButton
                material="tinted"
                size="md"
                onClick={onLogin}
                icon={<LogIn className="w-4 h-4" />}
                iconPosition="start"
                className="bg-slate-900 dark:bg-white text-white dark:text-black rounded-xl font-bold text-sm shadow-lg"
              >
                <span className="hidden sm:inline">Login</span>
              </GlassButton>
            ) : (
              /* ── Trigger button (same on mobile & desktop) ── */
              <div className="relative" ref={menuRef}>
                <button
                  onClick={() => setIsMenuOpen(!isMenuOpen)}
                  className="flex items-center space-x-2 p-1 rounded-xl bg-slate-100 dark:bg-white/5 border border-slate-200 dark:border-white/10 hover:border-brand-orange/50 transition-all active:scale-95"
                >
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-brand-orange to-brand-yellow flex items-center justify-center overflow-hidden relative">
                    {avatarUrl ? (
                      <img src={avatarUrl} alt="Avatar" className="w-full h-full object-cover" />
                    ) : (
                      <User className="w-4 h-4 text-black" />
                    )}
                  </div>
                  <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {/* ── DESKTOP DROPDOWN (md+) — Liquid Glass ── */}
                {isMenuOpen && (
                  <GlassCard
                    blur={12}
                    tint={0.82}
                    className="max-md:hidden absolute right-0 mt-3 w-72 rounded-2xl p-2 overflow-hidden animate-in zoom-in-95 duration-200 z-[110]"
                  >
                    {renderMenuContent()}
                  </GlassCard>
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── MOBILE BOTTOM SHEET DRAWER (< md) ── */}
      {isLoggedIn && (
        <>
          {/* Backdrop */}
          <div
            className={`md:hidden fixed inset-0 z-[150] bg-black/60 backdrop-blur-sm transition-opacity duration-300 ${isMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
            onClick={() => setIsMenuOpen(false)}
          />

          {/* Drawer panel anchored at bottom */}
          <div
            ref={drawerRef}
            className={`md:hidden fixed bottom-0 inset-x-0 z-[160] w-full max-h-[88dvh] bg-white dark:bg-[#111114] border-t border-slate-200 dark:border-white/10 rounded-t-[2.5rem] shadow-[0_-20px_50px_rgba(0,0,0,0.4)] flex flex-col transition-transform duration-300 ease-out p-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] ${isMenuOpen ? 'translate-y-0' : 'translate-y-full'}`}
          >
            {/* Drag Handle Indicator */}
            <div className="w-12 h-1.5 bg-slate-300 dark:bg-white/20 rounded-full mx-auto mb-3 shrink-0" />

            {/* Scrollable content */}
            <div className="flex-1 overflow-y-auto px-1 custom-scrollbar">
              {renderMenuContent()}
            </div>
          </div>
        </>
      )}
    </>
  );
};

export default Header;
