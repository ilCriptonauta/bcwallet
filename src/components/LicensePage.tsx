'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { useAccountNfts } from '@/helpers';
import { useGetAccountInfo, useGetNetworkConfig } from '@/lib';
import { checkOnxProAccess, ONX_PRO_MIN_USD, type OnxProStatus } from '@/lib/onxPro';
import { NftMedia } from './NftMedia';
import { ShieldCheck, Award, Hash, ArrowUpRight, X, Folder, Rocket, PlusCircle, Coins } from 'lucide-react';

const LICENSE_COLLECTION = 'BCNPASS-40e72d';

const LicensePage: React.FC = () => {
    const account = useGetAccountInfo()?.account;
    const address = account?.address;
    const { network } = useGetNetworkConfig();
    const { items: nfts, isLoading } = useAccountNfts({ address, enabled: !!address });
    const [onxStatus, setOnxStatus] = useState<OnxProStatus | null>(null);

    useEffect(() => {
        window.scrollTo(0, 0);
    }, []);

    useEffect(() => {
        let active = true;
        if (!address || !network?.apiAddress) {
            setOnxStatus(null);
            return;
        }
        checkOnxProAccess(network.apiAddress, address, ONX_PRO_MIN_USD).then((status) => {
            if (active) setOnxStatus(status);
        });
        return () => { active = false; };
    }, [address, network?.apiAddress]);

    const license = useMemo(() => {
        return nfts.find(nft =>
            nft.collection === LICENSE_COLLECTION ||
            nft.name.toLowerCase().includes('bacon pass')
        );
    }, [nfts]);

    const hasOnxPro = Boolean(onxStatus?.hasOnxPro);
    const hasPro = Boolean(license || hasOnxPro);
    const onxValueUsd = onxStatus?.onxValueUsd ?? 0;
    const onxBalance = onxStatus?.onxBalance ?? 0;
    const onxProgress = Math.min(100, (onxValueUsd / ONX_PRO_MIN_USD) * 100);
    const remainingUsd = Math.max(0, ONX_PRO_MIN_USD - onxValueUsd);

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
                <div className="w-12 h-12 border-4 border-orange-500/20 border-t-orange-500 rounded-full animate-spin" />
                <p className="text-sm font-bold text-gray-400 uppercase tracking-widest animate-pulse">Verifying License...</p>
            </div>
        );
    }

    return (
        <div className="w-full max-w-2xl mx-auto py-8 px-6 animate-in fade-in slide-in-from-bottom-8 duration-1000 ease-out flex flex-col items-center">
            {/* Top Badge - Asset Hub Style */}
            <div className="mb-12 text-center">
                <span className="px-6 py-2.5 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-500 text-[10px] font-black uppercase tracking-[0.2em] inline-block">
                    Authentic Membership
                </span>
            </div>

            {/* Image Section - Centered 4:3 */}
            <div className="w-full max-w-[550px] relative group mb-16 flex items-center justify-center">
                <div className="absolute -inset-20 sm:-inset-32 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-brand-orange/30 via-brand-orange/0 to-transparent opacity-100 transition-opacity duration-700" />
                <div className="relative w-full aspect-[4/3] rounded-3xl overflow-hidden shadow-[0_48px_80px_-20px_rgba(0,0,0,0.4)] dark:shadow-[0_48px_80px_-20px_rgba(249,115,22,0.2)] bg-[#111] ring-1 ring-white/10 flex items-center justify-center">
                    {license ? (
                        <>
                            <NftMedia
                                src={license.originalImageUrl || license.imageUrl || ''}
                                alt={license.name}
                                mimeType={license.mimeType}
                                className="w-full h-full object-cover transform transition-transform duration-1000 group-hover:scale-110"
                                thumbnailFallback={license.thumbnailUrl || undefined}
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-700" />
                        </>
                    ) : (
                        <div className="w-full h-full border-4 border-dashed border-white/10 rounded-3xl flex flex-col items-center justify-center p-8 space-y-4 bg-white/[0.02]">
                            <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center">
                                <Award className="w-8 h-8 text-white/20" />
                            </div>
                            <p className="text-gray-400 font-black uppercase tracking-[0.2em] text-center text-xs px-4">
                                Buy your license <a href="https://oox.art/marketplace/collections/BCNPASS-40e72d" target="_blank" rel="noopener noreferrer" className="text-orange-500 hover:underline">here</a>
                            </p>
                        </div>
                    )}
                </div>

                {/* Floating Badge */}
                {license && (
                    <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 z-10">
                        <div className="bg-white dark:bg-[#1a1a1a] p-5 rounded-3xl shadow-2xl border border-slate-100 dark:border-white/10 animate-bounce cursor-default">
                            <div className="p-2.5 bg-brand-orange rounded-xl shadow-lg shadow-orange-500/20">
                                <Award className="w-6 h-6 text-white" />
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Info Section - Below Image */}
            <div className="w-full text-center space-y-12">
                <div className="space-y-6">
                    <h1 className="text-5xl sm:text-7xl font-black tracking-tighter leading-none bg-clip-text text-transparent bg-gradient-to-b from-slate-900 to-slate-700 dark:from-white dark:to-slate-400">
                        {license ? license.name : 'Bacon Pass'}
                    </h1>

                    <p className="text-slate-500 dark:text-gray-400 text-lg font-medium leading-relaxed max-w-xl mx-auto">
                        This unique SFT identifier grants you unlimited lifetime access to the entire <span className="text-slate-900 dark:text-white font-bold">Bacon Wallet</span> ecosystem, including advanced minting tools and analytics.
                    </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-xl mx-auto">
                    <div className="p-6 rounded-3xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 group hover:border-brand-orange/30 transition-colors text-left">
                        <div className="flex items-center gap-2 text-slate-400 dark:text-gray-500 mb-2">
                            <Hash className="w-4 h-4" />
                            <span className="text-[10px] font-black uppercase tracking-wider">Token ID</span>
                        </div>
                        <p className="text-sm font-black truncate">{license ? license.identifier : 'BCNPASS-40e72d-??'}</p>
                    </div>
                    <div className="p-6 rounded-3xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 group hover:border-brand-orange/30 transition-colors text-left">
                        <div className="flex items-center gap-2 text-slate-400 dark:text-gray-400 mb-2">
                            <Award className="w-4 h-4 text-orange-500" />
                            <span className="text-[10px] font-black uppercase tracking-wider text-orange-500">Rights</span>
                        </div>
                        <p className="text-sm font-black">LIFETIME ACCESS</p>
                    </div>
                </div>

                <div className="pt-10 border-t border-slate-100 dark:border-white/5 flex flex-col sm:flex-row items-center justify-between gap-6 max-w-xl mx-auto">
                    <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center border ${hasPro ? 'bg-green-500/10 border-green-500/20' : 'bg-gray-500/10 border-gray-500/20'}`}>
                            {hasPro ? (
                                <ShieldCheck className="w-5 h-5 text-green-500" />
                            ) : (
                                <X className="w-5 h-5 text-gray-400" />
                            )}
                        </div>
                        <div className="text-left">
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Status</p>
                            <p className={`text-sm font-black ${hasPro ? 'text-green-500' : 'text-gray-400'}`}>
                                {license ? 'Active License' : hasOnxPro ? 'Active via $ONX' : 'Inactive'}
                            </p>
                        </div>
                    </div>

                    {hasPro && (
                        <div className="px-6 py-2.5 rounded-2xl bg-orange-500/10 border border-orange-500/20 text-orange-500 text-[10px] font-black uppercase tracking-[0.2em]">
                            Pro Member
                        </div>
                    )}
                </div>

                {/* $ONX Hold Unlock Tracker */}
                <div className="max-w-xl mx-auto p-6 rounded-3xl bg-slate-50 dark:bg-white/[0.04] border border-slate-200/80 dark:border-white/10 text-left space-y-4">
                    <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                            <div className={`w-10 h-10 rounded-2xl flex items-center justify-center border ${hasOnxPro ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-500' : 'bg-orange-500/10 border-orange-500/20 text-orange-500'}`}>
                                <Coins className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-xs font-black uppercase tracking-wider text-slate-900 dark:text-white">
                                    Unlock PRO with $ONX
                                </p>
                                <p className="text-[11px] font-medium text-slate-500 dark:text-gray-400">
                                    Hold at least ${ONX_PRO_MIN_USD} worth of $ONX in your wallet
                                </p>
                            </div>
                        </div>
                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider shrink-0 ${hasOnxPro ? 'bg-emerald-500/15 text-emerald-500 border border-emerald-500/25' : 'bg-orange-500/10 text-orange-500 border border-orange-500/20'}`}>
                            {hasOnxPro ? 'Unlocked' : `$${onxValueUsd.toFixed(2)} / $${ONX_PRO_MIN_USD}`}
                        </span>
                    </div>

                    <div className="space-y-2">
                        <div className="w-full h-2.5 rounded-full bg-slate-200 dark:bg-white/10 overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-700 ${hasOnxPro ? 'bg-emerald-500' : 'bg-gradient-to-r from-orange-500 to-yellow-500'}`}
                                style={{ width: `${onxProgress}%` }}
                            />
                        </div>
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-gray-400">
                            <span>
                                Balance: {onxBalance.toLocaleString('en-US', { maximumFractionDigits: 2 })} $ONX (${onxValueUsd.toFixed(2)})
                            </span>
                            {!hasOnxPro && (
                                <a
                                    href="https://xexchange.com/swap?firstToken=EGLD&secondToken=ONX-3e51c8"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 text-orange-500 hover:underline font-black"
                                >
                                    <span>+${remainingUsd.toFixed(2)} needed</span>
                                    <ArrowUpRight className="w-3.5 h-3.5" />
                                </a>
                            )}
                        </div>
                    </div>
                </div>

                {/* Benefits Section - Only visible if no PRO access */}
                {!hasPro && (
                    <div className="pt-16 w-full max-w-xl mx-auto space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-300">
                        <div className="text-left space-y-2">
                            <h3 className="text-xl font-black uppercase tracking-tighter text-slate-900 dark:text-white">
                                Exclusive Benefits
                            </h3>
                            <div className="h-1 w-12 bg-orange-500 rounded-full" />
                        </div>

                        <div className="grid gap-4">
                            {[
                                {
                                    icon: <Folder className="w-5 h-5 text-orange-500" />,
                                    title: "Advanced Organization",
                                    desc: "Up to 50 folders to organize your NFT collections exactly how you want."
                                },
                                {
                                    icon: <Rocket className="w-5 h-5 text-orange-500" />,
                                    title: "Simplified Collection Creation",
                                    desc: "Deploy new Smart Contract collections with a single click and no technical knowledge."
                                },
                                {
                                    icon: <PlusCircle className="w-5 h-5 text-orange-500" />,
                                    title: "One-Click Minting",
                                    desc: "Mint new NFTs and SFTs directly from your dashboard with optimized gas costs."
                                }
                            ].map((benefit, i) => (
                                <div key={i} className="flex gap-4 p-5 rounded-3xl bg-slate-50 dark:bg-white/5 border border-slate-100 dark:border-white/5 group hover:border-brand-orange/20 transition-all">
                                    <div className="flex-shrink-0 w-12 h-12 rounded-2xl bg-white dark:bg-[#1a1a1a] shadow-sm border border-slate-100 dark:border-white/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                                        {benefit.icon}
                                    </div>
                                    <div className="text-left space-y-1">
                                        <p className="font-black text-sm uppercase tracking-tight text-slate-900 dark:text-white">
                                            {benefit.title}
                                        </p>
                                        <p className="text-xs text-slate-500 dark:text-gray-400 font-medium leading-relaxed">
                                            {benefit.desc}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default LicensePage;
