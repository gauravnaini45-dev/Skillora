import { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  Coins,
  Flame,
  GraduationCap,
  HelpCircle,
  Sparkles,
  X,
} from 'lucide-react';
import heroJpg from '../../assets/images/hero_skillswap_campus_1797325613617.jpg';
import heroWebp from '../../assets/images/hero_skillswap_campus_1797325613617.webp';
import heroMobileWebp from '../../assets/images/hero_skillswap_campus_mobile.webp';
import { MAX_ACTIVE_BOOKINGS } from '../../data/seedData';
import {
  formatCreditCount,
  formatRelativeTimeFromNow,
  formatSessionDate,
  formatSessionTimeRange,
} from '../../lib/formatters';
import {
  Booking,
  Member,
  MemberGamification,
  NavSection,
  WalletSummary,
} from '../../types/skillswap';

interface DashboardViewProps {
  activeMember: Member;
  wallet: WalletSummary;
  gamification: MemberGamification;
  upcomingLearnerBookings: Booking[];
  actionableMentorBookings: Booking[];
  unratedCompletedCount: number;
  onboardingDismissed: boolean;
  onDismissOnboarding: () => void;
  onNavigate: (section: NavSection) => void;
  onCompleteSession: (bookingId: string) => void;
}

export function DashboardView({
  activeMember,
  wallet,
  gamification,
  upcomingLearnerBookings,
  actionableMentorBookings,
  unratedCompletedCount,
  onboardingDismissed,
  onDismissOnboarding,
  onNavigate,
  onCompleteSession,
}: DashboardViewProps) {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [showStreakInfo, setShowStreakInfo] = useState(false);

  const checklistItems = [
    {
      id: 'book',
      label: 'Book your first peer learning session in the Marketplace',
      done: gamification.stats.activeBookingsCount > 0 || gamification.stats.completedLearningCount > 0,
      actionLabel: 'Browse Marketplace',
      target: 'marketplace' as NavSection,
    },
    {
      id: 'teach',
      label: 'Teach a skill and mark a session completed in Mentor Desk',
      done: gamification.stats.completedTeachingCount > 0,
      actionLabel: 'Open Mentor Desk',
      target: 'mentor-desk' as NavSection,
    },
    {
      id: 'rate',
      label: 'Rate a completed lesson to help peers pick great mentors',
      done: unratedCompletedCount === 0 && gamification.stats.completedLearningCount > 0,
      actionLabel: 'Review Sessions',
      target: 'sessions' as NavSection,
    },
  ];

  const completedChecklistCount = checklistItems.filter((item) => item.done).length;

  return (
    <div className="space-y-8">
      {/* Hero Split Section */}
      <section
        aria-labelledby="hero-heading"
        className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12"
      >
        <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
              Teach One Hour. Learn One Hour.
            </p>
            <h1
              id="hero-heading"
              className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl lg:text-4xl dark:text-slate-100"
            >
              Hi {activeMember.name}, welcome to SkillSwap
            </h1>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Your Skills Have Value. Share Them. Grow Together. Teach one hour, earn time credits,
              and spend them to learn from fellow students instead of using money.
            </p>

            {/* 3-Step How It Works Mental Model */}
            <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                How it works
              </p>
              <ol className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <li>
                  <span className="font-mono text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                    01. Start with 10 Credits
                  </span>
                  <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                    Everyone begins with 10
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    Ready to book your first session right away.
                  </p>
                </li>
                <li>
                  <span className="font-mono text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                    02. Book in Marketplace
                  </span>
                  <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                    Credits held immediately
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    Pick a peer mentor and reserve an open slot.
                  </p>
                </li>
                <li>
                  <span className="font-mono text-xs font-semibold text-indigo-700 dark:text-indigo-400">
                    03. Teach in Mentor Desk
                  </span>
                  <p className="mt-1 text-sm font-medium text-slate-900 dark:text-slate-100">
                    Earn credits on completion
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    Credits are awarded once marked Completed.
                  </p>
                </li>
              </ol>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
            >
              <span>Browse Skill Marketplace</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('mentor-desk')}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <span>Offer a Skill</span>
            </button>
          </div>
        </div>

        {/* Right Hero Media Column */}
        <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-900 lg:col-span-5 dark:border-slate-800">
          {!heroImgFailed ? (
            <picture>
              <source
                type="image/webp"
                srcSet={`${heroMobileWebp} 480w, ${heroWebp} 760w`}
                sizes="(max-width: 1023px) 92vw, 440px"
              />
              <img
                src={heroJpg}
                alt="University students collaborating around a laptop and notebooks during a SkillSwap peer mentoring session"
                width={760}
                height={424}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="h-64 w-full object-cover lg:h-full"
              />
            </picture>
          ) : (
            <div className="flex h-64 w-full flex-col items-center justify-center bg-slate-100 p-8 text-center lg:h-full dark:bg-slate-900">
              <GraduationCap className="h-12 w-12 text-indigo-600 dark:text-indigo-400" />
              <p className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
                Student Peer Mentoring
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                Signed in as {activeMember.name} · {activeMember.roleSummary}
              </p>
            </div>
          )}
          <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-slate-950/85 px-5 py-4 text-white backdrop-blur-xs">
            <p className="text-xs font-medium text-indigo-100">
              Active Demo Profile · {activeMember.name}
              {activeMember.rollNumber ? ` · Roll No. ${activeMember.rollNumber}` : ''}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-white">
              {activeMember.roleSummary}
            </p>
          </div>
        </div>
      </section>

      {/* 4-Column Full-Width KPI Strip */}
      <section aria-label="Account summary metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {/* Credits KPI */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span className="text-sm font-medium">Credit Balance</span>
              <Coins className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            </div>
            <p className="mt-3 font-mono text-3xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {wallet.balance}
            </p>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span className="tabular-nums">
                +{wallet.totalEarned} earned · −{wallet.totalSpent} spent
              </span>
              <button
                type="button"
                onClick={() => onNavigate('wallet')}
                className="-my-1 -mr-1.5 rounded-md px-1.5 py-1 font-medium text-indigo-700 hover:underline dark:text-indigo-400 whitespace-nowrap shrink-0"
              >
                Ledger
              </button>
            </div>
          </div>

          {/* XP & Level KPI */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span className="text-sm font-medium">Level & Experience</span>
              <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            </div>
            <div className="mt-3 flex items-baseline justify-between gap-2">
              <p className="text-xl font-bold text-slate-900 dark:text-slate-100">
                {gamification.level.name}
              </p>
              <span className="font-mono text-sm font-semibold text-indigo-700 tabular-nums dark:text-indigo-400">
                {gamification.totalXp} XP
              </span>
            </div>
            <div
              className="mt-3 h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
              role="progressbar"
              aria-valuenow={gamification.level.progressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Progress to ${gamification.level.nextLevelName ?? 'max level'}`}
            >
              <div
                className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
                style={{ width: `${gamification.level.progressPercent}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-600 tabular-nums dark:text-slate-400">
              {gamification.level.nextLevelName
                ? `${gamification.level.xpNeededForNext} XP to ${gamification.level.nextLevelName}`
                : 'Maximum Grandmaster tier reached'}
            </p>
          </div>

          {/* Learning Streak KPI */}
          <div className="relative rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span className="text-sm font-medium">Activity Streak</span>
              <button
                type="button"
                onClick={() => setShowStreakInfo((v) => !v)}
                aria-expanded={showStreakInfo}
                aria-label="How learning streaks work"
                className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <HelpCircle className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <Flame className="h-6 w-6 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              <p className="font-mono text-3xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                {gamification.streakDays}
                <span className="ml-1.5 font-sans text-sm font-normal text-slate-600 dark:text-slate-400">
                  {gamification.streakDays === 1 ? 'day' : 'days'}
                </span>
              </p>
            </div>
            <p className="mt-2 text-xs text-slate-600 dark:text-slate-400">
              {showStreakInfo
                ? 'Counts consecutive calendar days with a completed or booked SkillSwap session.'
                : 'Consecutive days of real learning or teaching activity.'}
            </p>
          </div>

          {/* Active Bookings Quota KPI */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-400">
              <span className="text-sm font-medium">Active Bookings</span>
              <CalendarClock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            </div>
            <p className="mt-3 font-mono text-3xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              {gamification.stats.activeBookingsCount}
              <span className="text-lg text-slate-600 dark:text-slate-400">
                /{MAX_ACTIVE_BOOKINGS}
              </span>
            </p>
            <div className="mt-2 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
              <span>{gamification.stats.totalCompletedSessions} completed total</span>
              <button
                type="button"
                onClick={() => onNavigate('sessions')}
                className="-my-1 -mr-1.5 rounded-md px-1.5 py-1 font-medium text-indigo-700 hover:underline dark:text-indigo-400 whitespace-nowrap shrink-0"
              >
                View all
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Beginner Onboarding Guide (inline, dismissible, never a blocking popup) */}
      {!onboardingDismissed && (
        <section
          aria-labelledby="onboarding-title"
          className="rounded-2xl border border-indigo-200 bg-indigo-50/60 p-5 sm:p-6 dark:border-indigo-900/60 dark:bg-indigo-950/25"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="onboarding-title"
                className="text-base font-semibold text-slate-900 dark:text-slate-100"
              >
                Getting Started on SkillSwap ({completedChecklistCount}/3 complete)
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Every member starts with 10 time credits. Try booking a session, completing a
                teaching session, or switching demo members in the top bar to see how both sides
                update together.
              </p>
            </div>
            <button
              type="button"
              onClick={onDismissOnboarding}
              aria-label="Dismiss getting started guide"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-700 transition-colors hover:bg-indigo-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-indigo-900/50 dark:hover:text-slate-100"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
            {checklistItems.map((item) => (
              <li
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-indigo-200/80 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start gap-2.5">
                  {item.done ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <Circle
                      className="mt-0.5 h-4 w-4 shrink-0 text-slate-500"
                      aria-hidden="true"
                    />
                  )}
                  <span
                    className={`text-sm ${
                      item.done
                        ? 'text-slate-600 line-through dark:text-slate-400'
                        : 'font-medium text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate(item.target)}
                  className="mt-2 self-start rounded-md py-1 text-xs font-semibold text-indigo-700 hover:underline dark:text-indigo-400"
                >
                  {item.actionLabel} →
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Two-Column Main Activity & Progress Section */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Actionable & Upcoming Schedule */}
        <section
          aria-labelledby="schedule-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <h2
                id="schedule-heading"
                className="text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                Your Schedule & Action Items
              </h2>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                Upcoming learning bookings and teaching sessions ready to complete
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('sessions')}
              className="-my-1 -mr-1.5 rounded-md px-1.5 py-1 text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-400 whitespace-nowrap shrink-0"
            >
              Manage sessions
            </button>
          </div>

          <div className="mt-5 space-y-4">
            {/* Started mentor sessions ready to complete */}
            {actionableMentorBookings.map((booking) => (
              <div
                key={booking.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 sm:flex-row sm:items-center dark:border-emerald-900/60 dark:bg-emerald-950/20"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
                    <span className="font-semibold">Ready to Complete (Teaching)</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{booking.id}</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeTimeFromNow(booking.startTime)}</span>
                  </div>
                  <p className="mt-1 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {booking.skillTitle}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">
                    Learner: {booking.learnerName} · Earn +{formatCreditCount(booking.creditCost)} &
                    +75 XP
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onCompleteSession(booking.id)}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 whitespace-nowrap shrink-0"
                >
                  Mark Completed
                </button>
              </div>
            ))}

            {/* Unrated session nudge */}
            {unratedCompletedCount > 0 && (
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/60 p-4 sm:flex-row sm:items-center dark:border-amber-900/60 dark:bg-amber-950/20">
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    You have {unratedCompletedCount} completed{' '}
                    {unratedCompletedCount === 1 ? 'session' : 'sessions'} waiting for a rating
                  </p>
                  <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                    Leave a 1–5 star rating to earn +10 XP and keep mentor scores accurate.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('sessions')}
                  className="inline-flex min-h-10 items-center justify-center rounded-lg border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 whitespace-nowrap shrink-0 dark:border-amber-800 dark:bg-slate-900 dark:text-amber-300 dark:hover:bg-amber-950/60"
                >
                  Rate Now
                </button>
              </div>
            )}

            {/* Upcoming learner bookings */}
            {upcomingLearnerBookings.length === 0 && actionableMentorBookings.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center dark:border-slate-700">
                <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                  No upcoming booked sessions right now
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  You have {formatCreditCount(wallet.balance)} ready to spend in the Marketplace.
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('marketplace')}
                  className="mt-4 inline-flex min-h-10 items-center justify-center rounded-lg bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
                >
                  Book a Session
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-200 dark:divide-slate-800">
                {upcomingLearnerBookings.map((booking) => (
                  <li
                    key={booking.id}
                    className="flex flex-col justify-between gap-2 py-3.5 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                        <span className="font-mono text-indigo-700 dark:text-indigo-400">
                          {booking.id}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>Mentor: {booking.mentorName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{formatCreditCount(booking.creditCost)}</span>
                      </div>
                      <p className="mt-0.5 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {booking.skillTitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-slate-600 tabular-nums sm:text-right dark:text-slate-300">
                      <Clock className="h-3.5 w-3.5 shrink-0 text-slate-500" aria-hidden="true" />
                      <div>
                        <p className="font-medium text-slate-800 dark:text-slate-200">
                          {formatSessionDate(booking.startTime)}
                        </p>
                        <p className="text-slate-600 dark:text-slate-400">
                          {formatSessionTimeRange(booking.startTime, booking.endTime)}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Right: Learning & Teaching Progress Tracker */}
        <section
          aria-labelledby="progress-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between border-b border-slate-200 pb-4 dark:border-slate-800">
            <div>
              <h2
                id="progress-heading"
                className="text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                Learning Progress
              </h2>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                Real metrics from completed sessions
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('achievements')}
              className="-my-1 -mr-1.5 rounded-md px-1.5 py-1 text-sm font-medium text-indigo-700 hover:underline dark:text-indigo-400 whitespace-nowrap shrink-0"
            >
              Badges
            </button>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-5">
            <div>
              <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Skills Learned
              </dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                {gamification.stats.skillsLearnedCount}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Sessions Completed
              </dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                {gamification.stats.totalCompletedSessions}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Teaching Hours
              </dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                {gamification.stats.teachingHours}h
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Learning Hours
              </dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                {gamification.stats.learningHours}h
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Credits Earned
              </dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                +{gamification.stats.creditsEarned}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Achievements
              </dt>
              <dd className="mt-1 font-mono text-2xl font-semibold text-indigo-700 tabular-nums dark:text-indigo-400">
                {gamification.unlockedCount}/{gamification.achievements.length}
              </dd>
            </div>
          </dl>

          {/* Transparent XP Formula */}
          <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <Award className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>How XP is earned</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              +50 XP per completed learning session · +75 XP per completed teaching session · +25 XP
              per 4–5★ mentor rating · +10 XP for submitting feedback.
            </p>
          </div>

          {gamification.stats.skillsLearnedTitles.length > 0 && (
            <div className="mt-4 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <BookOpen className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>Completed Skills</span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {gamification.stats.skillsLearnedTitles.join(' · ')}
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
