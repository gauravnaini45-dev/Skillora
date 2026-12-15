import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  CalendarCheck,
  Coins,
  GraduationCap,
  LayoutDashboard,
  Menu,
  Moon,
  Settings,
  Store,
  Sun,
  Trophy,
  X,
} from 'lucide-react';
import { ConfettiBurst } from './components/ui/ConfettiBurst';
import { MemberAvatar } from './components/ui/MemberAvatar';
import { ToastContainer, ToastMessage } from './components/ui/ToastContainer';
import {
  bookSession,
  cancelBooking,
  completeSession,
  computeMemberGamification,
  createSkillOffer,
  getActiveLearnerBookings,
  getLeaderboard,
  getMemberBalance,
  getMemberById,
  getMemberWalletSummary,
  rateCompletedSession,
  switchActiveMember,
} from './lib/skillswapEngine';
import {
  loadSkillSwapState,
  loadThemePreference,
  resetSkillSwapState,
  saveSkillSwapState,
  saveThemePreference,
  ThemeMode,
} from './lib/storage';
import { DashboardView } from './components/views/DashboardView';
import { CreateOfferInput, NavSection, SkillSwapState } from './types/skillswap';

// Code-split secondary views for minimal initial JS overhead while Dashboard renders synchronously
const MarketplaceView = lazy(() =>
  import('./components/views/MarketplaceView').then((m) => ({ default: m.MarketplaceView }))
);
const MySessionsView = lazy(() =>
  import('./components/views/MySessionsView').then((m) => ({ default: m.MySessionsView }))
);
const MentorDeskView = lazy(() =>
  import('./components/views/MentorDeskView').then((m) => ({ default: m.MentorDeskView }))
);
const WalletView = lazy(() =>
  import('./components/views/WalletView').then((m) => ({ default: m.WalletView }))
);
const AchievementsView = lazy(() =>
  import('./components/views/AchievementsView').then((m) => ({ default: m.AchievementsView }))
);
const LeaderboardView = lazy(() =>
  import('./components/views/LeaderboardView').then((m) => ({ default: m.LeaderboardView }))
);
const SettingsView = lazy(() =>
  import('./components/views/SettingsView').then((m) => ({ default: m.SettingsView }))
);

interface NavItem {
  id: NavSection;
  label: string;
  pageTitle: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    pageTitle: 'SkillSwap — Teach One Hour. Learn One Hour.',
    icon: LayoutDashboard,
  },
  {
    id: 'marketplace',
    label: 'Marketplace',
    pageTitle: 'Skill Marketplace — SkillSwap',
    icon: Store,
  },
  {
    id: 'sessions',
    label: 'My Sessions',
    pageTitle: 'My Sessions — SkillSwap',
    icon: CalendarCheck,
  },
  {
    id: 'mentor-desk',
    label: 'Mentor Desk',
    pageTitle: 'Mentor Desk — SkillSwap',
    icon: GraduationCap,
  },
  {
    id: 'wallet',
    label: 'Wallet',
    pageTitle: 'Credit Wallet — SkillSwap',
    icon: Coins,
  },
  {
    id: 'achievements',
    label: 'Achievements',
    pageTitle: 'Achievements & XP — SkillSwap',
    icon: Award,
  },
  {
    id: 'leaderboard',
    label: 'Leaderboard',
    pageTitle: 'Leaderboard — SkillSwap',
    icon: Trophy,
  },
  {
    id: 'settings',
    label: 'Settings',
    pageTitle: 'Settings & Demo Controls — SkillSwap',
    icon: Settings,
  },
];

function ViewSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading view" className="space-y-6">
      <div className="h-8 w-56 animate-pulse rounded-lg bg-slate-200 dark:bg-slate-800" />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
          />
        ))}
      </div>
      <div className="h-72 animate-pulse rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" />
    </div>
  );
}

export default function App() {
  const [state, setState] = useState<SkillSwapState>(() => loadSkillSwapState());
  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(() => loadThemePreference());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [confettiKey, setConfettiKey] = useState(0);

  const pushToast = useCallback(
    (tone: ToastMessage['tone'], title: string, description?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, tone, title, description }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4800);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  // Persist state to LocalStorage asynchronously only after mutations (avoids blocking initial mount TBT)
  const hasMountedStateRef = useRef(false);
  useEffect(() => {
    if (!hasMountedStateRef.current) {
      hasMountedStateRef.current = true;
      return;
    }
    const persist = () => saveSkillSwapState(state);
    const win = window as Window & {
      requestIdleCallback?: (cb: IdleRequestCallback, opts?: IdleRequestOptions) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(persist, { timeout: 1000 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = globalThis.setTimeout(persist, 0);
    return () => globalThis.clearTimeout(timer);
  }, [state]);

  // Apply dark mode class cleanly on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    saveThemePreference(theme);
  }, [theme]);

  // Sync unique page title per section for SEO while preserving static production canonical URL
  useEffect(() => {
    const nav = NAV_ITEMS.find((n) => n.id === activeNav);
    if (nav) {
      document.title = nav.pageTitle;
    }
  }, [activeNav]);

  const activeMember = useMemo(
    () => getMemberById(state, state.activeMemberId) ?? state.members[0],
    [state]
  );

  const selectableDemoMembers = useMemo(
    () => state.members.filter((m) => m.isSelectableDemoMember),
    [state.members]
  );

  const wallet = useMemo(
    () => getMemberWalletSummary(state, activeMember.id),
    [state, activeMember.id]
  );

  const gamification = useMemo(
    () => computeMemberGamification(state, activeMember.id),
    [state, activeMember.id]
  );

  // Detect genuinely newly unlocked achievements for the active member
  const prevUnlockedRef = useRef<{ memberId: string; ids: Set<string> }>({
    memberId: activeMember.id,
    ids: new Set(gamification.achievements.filter((a) => a.unlocked).map((a) => a.id)),
  });

  useEffect(() => {
    const currentUnlockedIds = new Set(
      gamification.achievements.filter((a) => a.unlocked).map((a) => a.id)
    );
    if (prevUnlockedRef.current.memberId !== activeMember.id) {
      prevUnlockedRef.current = { memberId: activeMember.id, ids: currentUnlockedIds };
      return;
    }

    const newlyUnlocked = gamification.achievements.filter(
      (a) => a.unlocked && !prevUnlockedRef.current.ids.has(a.id)
    );
    if (newlyUnlocked.length > 0) {
      setConfettiKey((k) => k + 1);
      for (const badge of newlyUnlocked) {
        pushToast('success', `Achievement Unlocked: ${badge.title}`, badge.description);
      }
    }
    prevUnlockedRef.current = { memberId: activeMember.id, ids: currentUnlockedIds };
  }, [gamification.achievements, activeMember.id, pushToast]);

  const memberBalances = useMemo(() => {
    if (activeNav !== 'settings') return {};
    const map: Record<string, number> = {};
    for (const m of selectableDemoMembers) {
      map[m.id] = getMemberBalance(state, m.id);
    }
    return map;
  }, [activeNav, state, selectableDemoMembers]);

  const myLearnerBookings = useMemo(
    () => state.bookings.filter((b) => b.learnerId === activeMember.id),
    [state.bookings, activeMember.id]
  );

  const activeLearnerBookings = useMemo(
    () => getActiveLearnerBookings(state, activeMember.id),
    [state, activeMember.id]
  );

  const allMemberActiveSchedule = useMemo(() => {
    if (activeNav !== 'marketplace') return [];
    return state.bookings.filter(
      (b) =>
        b.status === 'Booked' &&
        (b.learnerId === activeMember.id || b.mentorId === activeMember.id)
    );
  }, [activeNav, state.bookings, activeMember.id]);

  const mentorBookings = useMemo(
    () => state.bookings.filter((b) => b.mentorId === activeMember.id),
    [state.bookings, activeMember.id]
  );

  const actionableMentorBookings = useMemo(() => {
    const nowMs = Date.now();
    return mentorBookings
      .filter((b) => b.status === 'Booked' && new Date(b.startTime).getTime() <= nowMs)
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [mentorBookings]);

  const unratedCompletedCount = useMemo(
    () =>
      myLearnerBookings.filter((b) => b.status === 'Completed' && b.rating === undefined).length,
    [myLearnerBookings]
  );

  const myOffers = useMemo(() => {
    if (activeNav !== 'mentor-desk') return [];
    return state.offers.filter((o) => o.mentorId === activeMember.id);
  }, [activeNav, state.offers, activeMember.id]);

  const topMentors = useMemo(
    () => (activeNav === 'leaderboard' ? getLeaderboard(state, 'mentors') : []),
    [activeNav, state]
  );
  const topLearners = useMemo(
    () => (activeNav === 'leaderboard' ? getLeaderboard(state, 'learners') : []),
    [activeNav, state]
  );

  // Centralized Action Handlers
  const handleNavigate = useCallback((section: NavSection) => {
    setActiveNav(section);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSwitchMember = useCallback(
    (memberId: string) => {
      const target = getMemberById(state, memberId);
      setState((prev) => switchActiveMember(prev, memberId));
      if (target) {
        pushToast(
          'info',
          `Switched to ${target.name}`,
          `${target.roleSummary} · Wallet and sessions updated.`
        );
      }
    },
    [state, pushToast]
  );

  const handleBookSlot = useCallback(
    (offerId: string, slotId: string) => {
      const result = bookSession(state, activeMember.id, offerId, slotId, new Date());
      if (result.ok && result.data) {
        setState(result.state);
        pushToast(
          'success',
          `Booked ${result.data.skillTitle}`,
          `Booking ${result.data.id} confirmed · −${result.data.creditCost} credits deducted.`
        );
      } else if (result.error) {
        pushToast('error', 'Booking Blocked', result.error);
      }
      return result;
    },
    [state, activeMember.id, pushToast]
  );

  const handleCancelBooking = useCallback(
    (bookingId: string) => {
      const result = cancelBooking(state, activeMember.id, bookingId, new Date());
      if (result.ok && result.data) {
        setState(result.state);
        pushToast(
          'info',
          'Session Cancelled',
          `Refunded +${result.data.refundCredits} credits (${result.data.refundPercentage}% policy) and released slot.`
        );
      } else if (result.error) {
        pushToast('error', 'Cancellation Failed', result.error);
      }
      return result;
    },
    [state, activeMember.id, pushToast]
  );

  const handleRateBooking = useCallback(
    (bookingId: string, rating: number, comment: string) => {
      const result = rateCompletedSession(
        state,
        activeMember.id,
        bookingId,
        rating,
        comment,
        new Date()
      );
      if (result.ok && result.data) {
        setState(result.state);
        pushToast(
          'success',
          `Submitted ${rating}/5 Rating (+10 XP)`,
          `Offer average rating updated immediately to ${result.data.updatedAverageRating.toFixed(1)}★.`
        );
      } else if (result.error) {
        pushToast('error', 'Rating Failed', result.error);
      }
      return result;
    },
    [state, activeMember.id, pushToast]
  );

  const handleCreateOffer = useCallback(
    (input: CreateOfferInput) => {
      const result = createSkillOffer(state, activeMember.id, input, new Date());
      if (result.ok && result.data) {
        setState(result.state);
        pushToast(
          'success',
          'Skill Offer Published',
          `"${result.data.title}" is now live in the Marketplace.`
        );
      } else if (result.error) {
        pushToast('error', 'Could Not Publish Offer', result.error);
      }
      return result;
    },
    [state, activeMember.id, pushToast]
  );

  const handleCompleteSession = useCallback(
    (bookingId: string) => {
      const result = completeSession(state, activeMember.id, bookingId, new Date());
      if (result.ok && result.data) {
        setState(result.state);
        setConfettiKey((k) => k + 1);
        pushToast(
          'success',
          `Session Completed (+${result.data.creditsEarned} credits, +75 XP)`,
          `Earnings recorded in your wallet ledger for ${result.data.booking.id}.`
        );
      } else if (result.error) {
        pushToast('error', 'Cannot Complete Session Yet', result.error);
      }
      return result;
    },
    [state, activeMember.id, pushToast]
  );

  const handleDismissOnboarding = useCallback(() => {
    setState((prev) => ({
      ...prev,
      onboardingDismissed: {
        ...prev.onboardingDismissed,
        [activeMember.id]: true,
      },
    }));
  }, [activeMember.id]);

  const handleResetDemoData = useCallback(() => {
    const fresh = resetSkillSwapState();
    setState(fresh);
    setActiveNav('dashboard');
    pushToast('info', 'Demo Data Reset', 'Restored fresh seed data with 10-credit ledger history.');
  }, [pushToast]);

  const currentNavItem = NAV_ITEMS.find((n) => n.id === activeNav) ?? NAV_ITEMS[0];

  const renderSidebarNav = () => (
    <div className="flex h-full flex-col justify-between">
      <div>
        {/* Brand Wordmark & Roll No. in Sidebar Menubar */}
        <div className="flex h-14 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800">
          <button
            type="button"
            onClick={() => handleNavigate('dashboard')}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
              <BookOpen className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">
              SkillSwap
            </span>
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
        <div className="border-b border-slate-200 px-5 py-2 dark:border-slate-800">
          <p className="font-mono text-xs font-medium text-slate-600 tabular-nums whitespace-nowrap dark:text-slate-400">
            Roll No. 2601030072
          </p>
        </div>

        {/* Navigation List */}
        <nav aria-label="Primary navigation" className="space-y-1 p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            const countHint =
              item.id === 'mentor-desk' && actionableMentorBookings.length > 0
                ? actionableMentorBookings.length
                : item.id === 'sessions' && activeLearnerBookings.length > 0
                  ? activeLearnerBookings.length
                  : null;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-10 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      active
                        ? 'text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span>{item.label}</span>
                </span>
                {countHint !== null && (
                  <span className="font-mono text-xs font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                    {countHint}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Active Profile Summary & Theme Toggle */}
      <div className="border-t border-slate-200 p-4 dark:border-slate-800">
        <div className="flex items-center gap-3">
          <MemberAvatar member={activeMember} size="sm" />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {activeMember.name}
            </p>
            <p className="truncate font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
              {wallet.balance} cr · {gamification.totalXp} XP
            </p>
          </div>
          <button
            type="button"
            onClick={() => setTheme((t) => (t === 'light' ? 'dark' : 'light'))}
            aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} mode`}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      {/* WCAG Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      <ConfettiBurst triggerKey={confettiKey} />

      <div className="flex min-h-screen">
        {/* Desktop Fixed Sidebar */}
        <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white lg:fixed lg:inset-y-0 lg:left-0 lg:block dark:border-slate-800 dark:bg-slate-900">
          {renderSidebarNav()}
        </aside>

        {/* Mobile Drawer Sidebar */}
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-40 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
          >
            <div
              className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
              onClick={() => setMobileMenuOpen(false)}
            />
            <aside className="relative z-50 w-72 max-w-[85vw] bg-white shadow-xl dark:bg-slate-900">
              {renderSidebarNav()}
            </aside>
          </div>
        )}

        {/* Right Workspace Column */}
        <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
          {/* Top Workspace Bar — Compact 56px height (well under 15% mobile sticky cap) */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-2 border-b border-slate-200 bg-white/95 px-3 backdrop-blur-xs sm:gap-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
            {/* Left Zone: Mobile Trigger + Breadcrumb + Roll No. */}
            <div className="flex min-w-0 items-center gap-2 sm:gap-2.5">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <Menu className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="hidden truncate text-sm font-semibold text-slate-900 whitespace-nowrap sm:inline dark:text-slate-100">
                {currentNavItem.label}
              </span>
              <span
                aria-hidden="true"
                className="hidden text-slate-300 sm:inline dark:text-slate-700"
              >
                ·
              </span>
              <span className="font-mono text-[11px] font-semibold text-indigo-700 tabular-nums whitespace-nowrap shrink-0 sm:text-xs dark:text-indigo-300">
                Roll No. 2601030072
              </span>
            </div>

            {/* Right Zone: Demo Member Selector + Live Balance + Single Primary CTA */}
            <div className="flex items-center gap-2 shrink-0 sm:gap-3">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <label
                  htmlFor="demo-member-select"
                  className="hidden text-xs font-medium text-slate-600 md:inline whitespace-nowrap dark:text-slate-400"
                >
                  Demo member:
                </label>
                <select
                  id="demo-member-select"
                  aria-label="Switch demo member"
                  value={activeMember.id}
                  onChange={(e) => handleSwitchMember(e.target.value)}
                  className="h-9 max-w-[100px] rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-900 sm:max-w-[260px] sm:px-2.5 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {selectableDemoMembers.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}: {m.roleSummary}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => handleNavigate('wallet')}
                  aria-label={`Credit wallet: ${wallet.balance} credits`}
                  className="inline-flex h-9 items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2 font-mono text-xs font-semibold text-indigo-800 tabular-nums transition-colors hover:bg-indigo-100 whitespace-nowrap shrink-0 sm:gap-1.5 sm:px-2.5 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-900/60"
                  title="Open Credit Wallet"
                >
                  <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sm:hidden">{wallet.balance} cr</span>
                  <span className="hidden sm:inline">{wallet.balance} credits</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() =>
                  handleNavigate(activeNav === 'marketplace' ? 'mentor-desk' : 'marketplace')
                }
                className="hidden min-h-9 items-center rounded-lg bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 lg:inline-flex whitespace-nowrap shrink-0"
              >
                {activeNav === 'marketplace' ? 'Offer a Skill' : 'Book a Skill'}
              </button>
            </div>
          </header>

          {/* Main Content Viewport */}
          <main
            id="main-content"
            className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8"
          >
            <Suspense fallback={<ViewSkeleton />}>
              {activeNav === 'dashboard' && (
                <DashboardView
                  activeMember={activeMember}
                  wallet={wallet}
                  gamification={gamification}
                  upcomingLearnerBookings={activeLearnerBookings}
                  actionableMentorBookings={actionableMentorBookings}
                  unratedCompletedCount={unratedCompletedCount}
                  onboardingDismissed={Boolean(state.onboardingDismissed[activeMember.id])}
                  onDismissOnboarding={handleDismissOnboarding}
                  onNavigate={handleNavigate}
                  onCompleteSession={handleCompleteSession}
                />
              )}

              {activeNav === 'marketplace' && (
                <MarketplaceView
                  offers={state.offers}
                  members={state.members}
                  activeMember={activeMember}
                  activeBalance={wallet.balance}
                  activeBookings={activeLearnerBookings}
                  allMemberActiveSchedule={allMemberActiveSchedule}
                  onBookSlot={handleBookSlot}
                  onNavigate={handleNavigate}
                />
              )}

              {activeNav === 'sessions' && (
                <MySessionsView
                  bookings={myLearnerBookings}
                  onCancelBooking={handleCancelBooking}
                  onRateBooking={handleRateBooking}
                  onNavigate={handleNavigate}
                />
              )}

              {activeNav === 'mentor-desk' && (
                <MentorDeskView
                  myOffers={myOffers}
                  mentorBookings={mentorBookings}
                  totalMentorCreditsEarned={wallet.totalEarned}
                  onCreateOffer={handleCreateOffer}
                  onCompleteSession={handleCompleteSession}
                />
              )}

              {activeNav === 'wallet' && (
                <WalletView
                  wallet={wallet}
                  memberName={activeMember.name}
                  onNavigate={handleNavigate}
                />
              )}

              {activeNav === 'achievements' && (
                <AchievementsView memberName={activeMember.name} gamification={gamification} />
              )}

              {activeNav === 'leaderboard' && (
                <LeaderboardView
                  activeMemberId={activeMember.id}
                  topMentors={topMentors}
                  topLearners={topLearners}
                />
              )}

              {activeNav === 'settings' && (
                <SettingsView
                  theme={theme}
                  onToggleTheme={setTheme}
                  demoMembers={selectableDemoMembers}
                  activeMemberId={activeMember.id}
                  memberBalances={memberBalances}
                  onSwitchMember={handleSwitchMember}
                  onResetDemoData={handleResetDemoData}
                />
              )}
            </Suspense>
          </main>

          {/* Quiet Editorial Footer */}
          <footer className="border-t border-slate-200 px-4 py-4 text-xs text-slate-600 sm:px-6 lg:px-8 dark:border-slate-800 dark:text-slate-400">
            <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 sm:flex-row sm:items-center">
              <p>
                SkillSwap — Teach One Hour. Learn One Hour. ·{' '}
                <span className="font-mono font-medium text-slate-700 dark:text-slate-300">
                  Roll No. 2601030072
                </span>
              </p>
              <p>Local demo persistence · Fictional peer profiles</p>
            </div>
          </footer>
        </div>
      </div>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
