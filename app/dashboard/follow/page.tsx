"use client";

import React, { useEffect, useState } from 'react';
import { useTranslation } from '@/components/I18nProvider';
import { subscriptionService } from '@/lib/services/subscription.service';
import { PersonDTO, SubscriptionStatsDTO } from '@/lib/types/api';
import { toast } from 'sonner';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Bell,
    UserMinus,
    UserPlus,
    Loader2,
    UserX,
    ChevronRight,
    Search,
    UserCheck
} from 'lucide-react';
import SmartImage from '@/components/SmartImage';
import { cn } from '@/lib/ui';

type TabType = 'followers' | 'following';

export default function FollowPage() {
    const { t } = useTranslation();
    const [activeTab, setActiveTab] = useState<TabType>('following');
    const [stats, setStats] = useState<SubscriptionStatsDTO | null>(null);
    const [users, setUsers] = useState<PersonDTO[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(0);
    const [hasMore, setHasMore] = useState(true);

    useEffect(() => {
        loadStats();
    }, []);

    useEffect(() => {
        setUsers([]);
        setPage(0);
        setHasMore(true);
        loadUsers(0, activeTab);
    }, [activeTab]);

    const loadStats = async () => {
        try {
            const data = await subscriptionService.getSubscriptionStats();
            setStats(data);
        } catch (error) {
            console.error("Failed to load stats", error);
        }
    };

    const loadUsers = async (pageToLoad: number, type: TabType) => {
        setLoading(true);
        try {
            const response = type === 'following'
                ? await subscriptionService.getFollowing(pageToLoad)
                : await subscriptionService.getFollowers(pageToLoad);

            if (pageToLoad === 0) {
                setUsers(response.content);
            } else {
                setUsers(prev => [...prev, ...response.content]);
            }
            setHasMore(response.number + 1 < response.totalPages);
        } catch (error) {
            console.error("Failed to load users", error);
            toast.error(t('common.errorLoadingUsers'));
        } finally {
            setLoading(false);
        }
    };

    const handleUnsubscribe = async (userId: string) => {
        try {
            await subscriptionService.unsubscribe(userId);
            toast.success(t('common.unsubscribed'));
            setUsers(prev => prev.filter(u => u.userId !== userId));
            loadStats();
        } catch (error) {
            toast.error(t('common.errorUnsubscribing'));
        }
    };

    const handleSubscribe = async (userId: string) => {
        try {
            await subscriptionService.subscribe(userId);
            toast.success(t('common.subscribed'));
            loadStats();
        } catch (error) {
            toast.error(t('common.errorSubscribing'));
        }
    };

    const containerVariants = {
        hidden: { opacity: 0 },
        visible: {
            opacity: 1,
            transition: {
                staggerChildren: 0.1
            }
        }
    };

    const cardVariants = {
        hidden: { opacity: 0, y: 20 },
        visible: { opacity: 1, y: 0 }
    };

    return (
        <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mx-auto my-0 max-w-200 px-3 py-[15px] min-[480px]:px-5 min-[480px]:py-[25px] md:px-[25px] md:py-8 lg:px-5 lg:py-10"
        >

            {/* Header épuré */}
            <div className="mb-10 max-md:mb-6">
                <div className="flex items-center gap-4 max-[479px]:flex-col max-[479px]:gap-3 max-[479px]:text-center">
                    <div className="bg-[linear-gradient(135deg,#6A1B9A,#8E24AA)] p-3 rounded-2xl flex items-center justify-center shadow-[0_8px_16px_rgba(106,27,154,0.2)]">
                        <Bell size={28} color="white" />
                    </div>
                    <h1 className="m-0 bg-linear-to-r from-[#111827] to-[#6B7280] bg-clip-text text-[22px] font-extrabold leading-[1.2] text-transparent min-[480px]:text-[26px] md:text-[28px] lg:text-[32px]">
                        {t('follow.title')}
                    </h1>
                </div>
            </div>

            {/* Stats Section */}
            <div className="mb-[clamp(20px,4vw,32px)] grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 min-[480px]:gap-4 md:gap-[18px] lg:gap-5">
                {[
                    { id: 'followers', label: t('follow.followers'), count: stats?.followersCount || 0, icon: <UserCheck size={18} /> },
                    { id: 'following', label: t('follow.following'), count: stats?.followingCount || 0, icon: <UserPlus size={18} /> }
                ].map((stat, idx) => {
                    const isActive = activeTab === stat.id;
                    return (
                        <motion.div
                            key={idx}
                            whileHover={{ y: -5, boxShadow: '0 12px 20px -5px rgba(0,0,0,0.1)' }}
                            onClick={() => setActiveTab(stat.id as TabType)}
                            className={cn('flex cursor-pointer flex-col items-center gap-2 rounded-3xl p-6 text-center backdrop-blur-[10px] transition-all duration-200',
                                isActive ? 'border-2 border-solid border-[#6A1B9A] bg-[rgba(106,27,154,0.05)] shadow-[0_8px_20px_rgba(106,27,154,0.15)]' : 'border border-solid border-[#E5E7EB] bg-white')}
                        >
                            <div className={cn('mb-1 rounded-xl p-2 transition-all duration-200', isActive ? 'bg-[#6A1B9A] text-white' : 'bg-[rgba(106,27,154,0.1)] text-[#6A1B9A]')}>
                                {stat.icon}
                            </div>
                            <span className={cn('block text-[36px] font-black leading-[1]', isActive ? 'text-[#6A1B9A]' : 'text-[#111827]')}>
                                {stat.count}
                            </span>
                            <span className={cn('text-[13px] font-bold uppercase tracking-[1px]', isActive ? 'text-[#6A1B9A]' : 'text-[#6B7280]')}>
                                {stat.label}
                            </span>
                        </motion.div>
                    );
                })}
            </div>

            {/* Tabs - Style Segmented Control */}
            <div className="flex bg-[#F3F4F6] p-1.5 rounded-2xl mb-8 relative">
                {(['followers', 'following'] as TabType[]).map((tab) => (
                    <button className={cn('z-[1] flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border-none p-3.5 text-[15px] font-bold transition-all duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] max-[479px]:p-2.5 max-[479px]:text-[13px]',
                            activeTab === tab ? 'bg-white text-[#6A1B9A] shadow-[0_4px_12px_rgba(0,0,0,0.08)]' : 'bg-transparent text-[#6B7280]')}
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                    >
                        {tab === 'following' ? <UserPlus size={16} /> : <UserCheck size={16} />}
                        {tab === 'following' ? t('follow.following') : t('follow.followers')}
                    </button>
                ))}
            </div>

            {/* User List */}
            <AnimatePresence mode="wait">
                <motion.div
                    key={activeTab}
                    variants={containerVariants}
                    initial="hidden"
                    animate="visible"
                    exit="hidden"
                    className="w-full"
                >
                    {users.length === 0 && !loading ? (
                        <motion.div className="text-center py-20 px-10 bg-[#ffffff] rounded-3xl border border-dashed border-[#E5E7EB] text-[#6B7280]"
                            initial={{ opacity: 0, scale: 0.9 }}
                            animate={{ opacity: 1, scale: 1 }}
                        >
                            <div className="bg-[#F3F4F6] w-20 h-20 rounded-full flex items-center justify-center mt-0 mx-auto mb-6">
                                <UserX className="opacity-[0.5]" size={40} />
                            </div>
                            <h3 className="text-[20px] font-bold text-[#111827] mb-2">
                                {t('follow.empty')}
                            </h3>
                            <p className="text-[15px] max-w-75 mx-auto my-0">
                                {activeTab === 'following'
                                    ? t('follow.emptyFollowingDesc')
                                    : t('follow.emptyFollowersDesc')}
                            </p>
                        </motion.div>
                    ) : (
                        <div className="flex flex-col gap-4">
                            {users.map(user => (
                                <motion.div
                                    key={user.userId}
                                    variants={cardVariants}
                                    initial="hidden"
                                    animate="visible"
                                    whileHover={{ scale: 1.01, x: 5 }}
                                    className="flex min-h-20 flex-wrap items-center rounded-[20px] border border-solid border-[#E5E7EB] bg-white p-5 shadow-[0_2px_8px_rgba(0,0,0,0.04)] transition-all duration-200 max-[479px]:gap-x-2.5 max-[479px]:gap-y-3 max-[479px]:p-3 lg:hover:translate-x-1 lg:hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] motion-reduce:transition-none"
                                >
                                    <div className="relative mr-5 size-16 shrink-0 max-[479px]:mr-0 max-[479px]:size-12">
                                        <SmartImage className="rounded-full border-[3px] border-solid border-[#F3F4F6] object-cover shadow-[0_4px_10px_rgba(0,0,0,0.1)]"
                                            src={user.profileImage}
                                            alt={[user.firstName, user.lastName].filter(Boolean).join(' ') || 'Photo de profil'}
                                            fill
                                            sizes="64px"
                                        />
                                        <div className="absolute bottom-0 right-0 w-4 h-4 bg-[#10b981] border-[3px] border-solid border-[#ffffff] rounded-full" />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <h4 className="m-0 text-[18px] font-bold text-[#111827] flex items-center gap-2">
                                            {user.firstName} {user.lastName}
                                        </h4>
                                        <p className="my-1 mx-0 text-[#6B7280] text-[14px] font-medium">
                                            @{user.email?.split('@')[0] || 'user'}
                                        </p>
                                        {user.occupation && (
                                            <div className="flex gap-1.5 flex-wrap mt-2">
                                                <span className="text-[11px] bg-[rgba(106,27,154,0.1)] text-[#6A1B9A] py-1 px-2.5 rounded-lg font-bold uppercase tracking-[0.5px]">
                                                    {user.occupation}
                                                </span>
                                            </div>
                                        )}
                                    </div>

                                    {activeTab === 'following' && (
                                        <motion.button className="ml-3 flex cursor-pointer items-center gap-2 rounded-xl border-[1.5px] border-solid border-[#ef4444] bg-transparent px-4.5 py-2.5 text-[14px] font-bold text-[#ef4444] transition-all duration-200 hover:bg-[#ef4444] hover:text-white max-[479px]:order-last max-[479px]:m-0 max-[479px]:min-h-11 max-[479px]:w-full max-[479px]:flex-1 max-[479px]:justify-center max-[479px]:px-3 max-[479px]:text-[13px]"
                                            whileHover={{ scale: 1.05 }}
                                            whileTap={{ scale: 0.95 }}
                                            onClick={() => handleUnsubscribe(user.userId)}
                                        >
                                            <UserMinus size={16} />
                                            <span>{t('follow.unsubscribe')}</span>
                                        </motion.button>
                                    )}

                                    <div className="ml-3 text-[#9CA3AF] opacity-[0.3] max-[479px]:hidden">
                                        <ChevronRight size={20} />
                                    </div>
                                </motion.div>
                            ))}
                        </div>
                    )}
                </motion.div>
            </AnimatePresence>

            {loading && (
                <div className="text-center p-10 text-[#6B7280] flex flex-col items-center gap-3">
                    <Loader2 className="animate-spin" size={32} />
                    <span className="font-semibold text-[15px]">{t('common.loading')}</span>
                </div>
            )}

            {!loading && hasMore && (
                <motion.div className="text-center mt-10"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                >
                    <motion.button className="max-[479px]:w-full max-[479px]:justify-center max-[479px]:px-5 max-[479px]:py-3 py-3.5 px-10 bg-[#6A1B9A] text-white border-none rounded-2xl font-bold text-[16px] cursor-pointer inline-flex items-center gap-2.5 shadow-[0_4px_12px_rgba(106,27,154,0.2)]"
                        whileHover={{ scale: 1.02, boxShadow: '0 8px 16px rgba(106,27,154,0.25)' }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                            const nextPage = page + 1;
                            setPage(nextPage);
                            loadUsers(nextPage, activeTab);
                        }}
                    >
                        <Search size={18} />
                        {t('common.loadMore')}
                    </motion.button>
                </motion.div>
            )}
        </motion.div>
    );
}