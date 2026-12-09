
'use client';

import React, { useState, useEffect } from 'react';
import { Zap, ArrowRight, X, Check, ShieldCheck, Wallet, Coins, ArrowUpRight } from 'lucide-react';
import { GlassCard } from '@/components/liquid-glass';
import { useGetAccountInfo, useGetNetworkConfig } from '@/lib';
import { checkOnxProAccess, ONX_PRO_MIN_USD, type OnxProStatus } from '@/lib/onxPro';

interface PromoBannerProps {
  onUpgrade: () => void;
}

const PromoBanner: React.FC<PromoBannerProps> = ({ onUpgrade }) => {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const account = useGetAccountInfo()?.account;
  const address = account?.address;
  const { network } = useGetNetworkConfig();
  const [onxStatus, setOnxStatus] = useState<OnxProStatus | null>(null);

  useEffect(() => {
    let active = true;
    if (!address || !network?.apiAddress) return;
    checkOnxProAccess(network.apiAddress, address, ONX_PRO_MIN_USD).then((status) => {
      if (active) {
        setOnxStatus(status);
        if (status.hasOnxPro) {
          onUpgrade();
        }
      }
    });
    return () => { active = false; };
  }, [address, network?.apiAddress, onUpgrade]);

  const onxValueUsd = onxStatus?.onxValueUsd ?? 0;
  const onxProgress = Math.min(100, (onxValueUsd / ONX_PRO_MIN_USD) * 100);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isModalOpen) {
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
  }, [isModalOpen]);

  const handlePayment = () => {
    setIsProcessing(true);
    // Simulate payment delay
    setTimeout(() => {
      setIsProcessing(false);
      setIsModalOpen(false);
      onUpgrade();
    }, 2000);
  };

  return (
    <div className="mt-24 px-4 sm:px-0">
      <div className="relative group overflow-hidden rounded-3xl bg-gradient-to-r from-orange-600 to-yellow-500 p-8 md:p-12 shadow-2xl shadow-orange-500/30 transition-transform duration-500 hover:scale-[1.01]">
        {/* Background Decor */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-black/10 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2 pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-8">
          <div className="flex flex-col md:flex-row items-center gap-6 text-center md:text-left">
            {/* Logo Icon */}
            <div className="w-20 h-20 bg-gray-900 rounded-2xl flex items-center justify-center shadow-2xl group-hover:rotate-6 transition-transform duration-500 overflow-hidden">
              <img
                src="/bacon-icon.png"
                alt="Bacon PASS"
                className="w-full h-full object-cover"
              />
            </div>

            <div>
              <h2 className="text-3xl md:text-4xl font-black text-gray-900 tracking-tighter mb-2">
                Unlock Full Bacon Powers
              </h2>
              <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-gray-900 font-black uppercase tracking-widest text-xs opacity-80 mt-2">
                <div className="flex items-center gap-2 px-4 py-1.5 bg-white/30 rounded-full backdrop-blur-md shadow-sm border border-white/20">
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  <span className="tracking-[0.1em]">Bacon PASS or hold ${ONX_PRO_MIN_USD} in $ONX</span>
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-3 px-8 py-5 bg-gray-900 text-white rounded-2xl font-black text-sm hover:px-10 transition-all shadow-xl active:scale-95 group/btn"
          >
            <span>Upgrade Now</span>
            <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
          </button>
        </div>
      </div>

      {/* Payment Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-xl" onClick={() => !isProcessing && setIsModalOpen(false)}></div>
          <GlassCard blur={14} tint={0.86} className="relative w-full max-w-lg rounded-3xl max-h-[90dvh] flex flex-col overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain scrollbar-hide p-7 md:p-9" style={{ touchAction: 'pan-y', WebkitOverflowScrolling: 'touch' }}>
            <button
              onClick={() => setIsModalOpen(false)}
              disabled={isProcessing}
              className="absolute top-6 right-6 w-10 h-10 rounded-full inline-flex items-center justify-center bg-gray-100/80 dark:bg-white/5 text-gray-400 hover:text-orange-500 hover:bg-orange-500/10 transition-all active:scale-95 disabled:opacity-50"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex flex-col items-center text-center space-y-3 mb-7">
              <div className="w-14 h-14 rounded-2xl bg-orange-500/10 flex items-center justify-center text-orange-500 border border-orange-500/20">
                <ShieldCheck className="w-8 h-8" />
              </div>
              <h2 className="text-2xl md:text-3xl font-black dark:text-white text-gray-900">Unlock Bacon PRO</h2>
              <p className="text-gray-500 dark:text-gray-400 text-xs sm:text-sm font-medium max-w-sm">
                Unlock up to 50 folders, custom folder colors, creator tools &amp; more with a <strong>Bacon PASS</strong> or by holding <strong>${ONX_PRO_MIN_USD} in $ONX</strong>.
              </p>
            </div>

            <div className="space-y-4">
              {/* Option 1: Bacon PASS */}
              <div className="w-full flex items-center justify-between p-5 rounded-3xl border-2 border-orange-500 bg-orange-500/5 dark:bg-orange-500/10 relative overflow-hidden">
                <div className="absolute top-0 right-6 bg-orange-500 text-gray-900 text-[9px] font-black px-3 py-1 rounded-b-xl uppercase tracking-widest">
                  Lifetime Value
                </div>
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-2xl bg-orange-500/15 border border-orange-500/30 flex items-center justify-center text-orange-500 shrink-0">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div className="text-left">
                    <p className="font-black dark:text-white text-gray-900 text-sm">Bacon PASS</p>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Lifetime License Key</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-lg font-black text-orange-500">OOX</p>
                  <p className="text-[9px] text-gray-400 font-bold uppercase">Marketplace</p>
                </div>
              </div>

              {/* Option 2: Hold $30 in $ONX */}
              <div className="w-full p-5 rounded-3xl border border-gray-200/80 dark:border-white/10 bg-gray-100/70 dark:bg-white/[0.04] space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-yellow-500/15 border border-yellow-500/25 flex items-center justify-center text-yellow-500 shrink-0">
                      <Coins className="w-5 h-5" />
                    </div>
                    <div className="text-left">
                      <p className="font-black dark:text-white text-gray-900 text-sm">Hold ${ONX_PRO_MIN_USD} in $ONX</p>
                      <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest">Auto-Unlock While Holding</p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-500 text-[10px] font-black shrink-0">
                    ${onxValueUsd.toFixed(2)} / ${ONX_PRO_MIN_USD}
                  </span>
                </div>

                <div className="w-full h-2 rounded-full bg-gray-200 dark:bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-orange-500 to-yellow-500 transition-all duration-700"
                    style={{ width: `${onxProgress}%` }}
                  />
                </div>
              </div>
            </div>

            <div className="mt-7 space-y-3">
              <a
                href="https://oox.art/marketplace/collections/BCNPASS-40e72d"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-4 bg-gradient-to-r from-orange-500 to-yellow-500 text-gray-900 font-black text-sm rounded-2xl shadow-xl shadow-orange-500/20 hover:scale-[1.01] active:scale-95 transition-all flex items-center justify-center space-x-2"
              >
                <Wallet className="w-4 h-4" />
                <span>Buy Bacon PASS on OOX</span>
              </a>
              <a
                href="https://xexchange.com/swap?firstToken=EGLD&secondToken=ONX-3e51c8"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3.5 bg-gray-100 dark:bg-white/10 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white font-black text-xs rounded-2xl hover:border-orange-500/40 active:scale-95 transition-all flex items-center justify-center space-x-2"
              >
                <Coins className="w-4 h-4 text-orange-500" />
                <span>Get $ONX on xExchange</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-gray-400" />
              </a>
              <p className="text-[10px] text-center text-gray-400 font-bold uppercase tracking-widest flex items-center justify-center gap-2 pt-1">
                <Check className="w-3 h-3 text-green-500" /> Instant On-Chain Verification
              </p>
            </div>
            </div>
          </GlassCard>
        </div>
      )}
    </div>
  );
};

export default PromoBanner;
