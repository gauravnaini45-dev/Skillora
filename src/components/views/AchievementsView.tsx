import { Award, CheckCircle2, Flame, Lock, Sparkles } from 'lucide-react';
import { LEVELS, XP_REWARDS } from '../../lib/skillswapEngine';
import { MemberGamification } from '../../types/skillswap';

interface AchievementsViewProps {
  memberName: string;
  gamification: MemberGamification;
}

export function AchievementsView({ memberName, gamification }: AchievementsViewProps) {
  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Achievements & Progression
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Every XP point, level, streak day, and badge for {memberName} is earned strictly from
          completed learning and teaching sessions.
        </p>
      </div>

      {/* Level & XP Overview */}
      <section
        aria-labelledby="level-heading"
        className="grid grid-cols-1 gap-6 lg:grid-cols-12"
      >
        <div className="rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-indigo-600 dark:text-indigo-400">
                Current Tier · Level {gamification.level.index} of {LEVELS.length}
              </p>
              <h2
                id="level-heading"
                className="mt-1 text-2xl font-bold text-slate-900 dark:text-slate-100"
              >
                {gamification.level.name}
              </h2>
            </div>
            <div className="text-right">
              <p className="font-mono text-2xl font-bold text-indigo-600 tabular-nums dark:text-indigo-400">
                {gamification.totalXp} XP
              </p>
              <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                {gamification.level.nextLevelName
                  ? `${gamification.level.xpNeededForNext} XP until ${gamification.level.nextLevelName}`
                  : 'Top tier unlocked'}
              </p>
            </div>
          </div>

          <div
            className="mt-5 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"
            role="progressbar"
            aria-valuenow={gamification.level.progressPercent}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label="Progress toward next level"
          >
            <div
              className="h-full rounded-full bg-indigo-600 transition-all duration-300 dark:bg-indigo-500"
              style={{ width: `${gamification.level.progressPercent}%` }}
            />
          </div>

          {/* 6-Level Progression Ladder */}
          <ol className="mt-6 grid grid-cols-2 gap-3 border-t border-slate-200 pt-5 sm:grid-cols-3 dark:border-slate-800">
            {LEVELS.map((tier, idx) => {
              const reached = gamification.totalXp >= tier.minXp;
              const isCurrent = tier.name === gamification.level.name;
              return (
                <li
                  key={tier.name}
                  className={`rounded-xl border p-3 text-xs ${
                    isCurrent
                      ? 'border-indigo-500 bg-indigo-50/70 dark:border-indigo-500 dark:bg-indigo-950/35'
                      : reached
                        ? 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-950/40'
                        : 'border-slate-200 bg-white opacity-70 dark:border-slate-800 dark:bg-slate-900'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      L{idx + 1}
                    </span>
                    {reached ? (
                      <CheckCircle2
                        className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400"
                        aria-hidden="true"
                      />
                    ) : (
                      <Lock className="h-3 w-3 text-slate-400" aria-hidden="true" />
                    )}
                  </div>
                  <p className="mt-1 font-semibold text-slate-900 dark:text-slate-100">
                    {tier.name}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums dark:text-slate-400">
                    {tier.minXp} XP
                  </p>
                </li>
              );
            })}
          </ol>
        </div>

        {/* Transparent XP Breakdown + Streak */}
        <div className="flex flex-col justify-between gap-5 rounded-2xl border border-slate-200 bg-white p-6 lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <div>
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Transparent XP Breakdown
              </h2>
            </div>

            <dl className="mt-4 divide-y divide-slate-200 text-sm dark:divide-slate-800">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600 dark:text-slate-400">
                  Learning completed (+{XP_REWARDS.LEARNING_COMPLETED} XP each)
                </dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {gamification.xpBreakdown.learningXp} XP
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600 dark:text-slate-400">
                  Teaching completed (+{XP_REWARDS.TEACHING_COMPLETED} XP each)
                </dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {gamification.xpBreakdown.teachingXp} XP
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600 dark:text-slate-400">
                  Positive ratings received (+{XP_REWARDS.POSITIVE_MENTOR_RATING} XP each)
                </dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {gamification.xpBreakdown.positiveFeedbackXp} XP
                </dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-slate-600 dark:text-slate-400">
                  Helpful reviews submitted (+{XP_REWARDS.SUBMIT_REVIEW} XP each)
                </dt>
                <dd className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {gamification.xpBreakdown.reviewXp} XP
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Flame className="h-5 w-5 text-amber-500" aria-hidden="true" />
                <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {gamification.streakDays}-Day Learning Streak
                </span>
              </div>
              <span className="font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
                {gamification.activeDatesCount} active{' '}
                {gamification.activeDatesCount === 1 ? 'day' : 'days'}
              </span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              Streaks track consecutive calendar days where you booked or completed a real session.
              No artificial penalties or misleading multipliers—just steady learning momentum.
            </p>
          </div>
        </div>
      </section>

      {/* Achievement Badges Grid */}
      <section aria-labelledby="badges-heading">
        <div className="flex items-center justify-between">
          <div>
            <h2
              id="badges-heading"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Milestone Badges
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {gamification.unlockedCount} of {gamification.achievements.length} unlocked
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {gamification.achievements.map((badge) => {
            const pct = Math.min(
              100,
              Math.round((badge.progressCurrent / Math.max(1, badge.progressTarget)) * 100)
            );
            return (
              <article
                key={badge.id}
                className={`flex flex-col justify-between rounded-2xl border p-5 ${
                  badge.unlocked
                    ? 'border-indigo-200 bg-white dark:border-indigo-800/80 dark:bg-slate-900'
                    : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                        badge.unlocked
                          ? 'bg-indigo-600 text-white'
                          : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {badge.unlocked ? (
                        <Award className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <Lock className="h-4 w-4" aria-hidden="true" />
                      )}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 text-xs font-semibold ${
                        badge.unlocked
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {badge.unlocked ? (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Unlocked</span>
                        </>
                      ) : (
                        <span>In Progress</span>
                      )}
                    </span>
                  </div>

                  <h3 className="mt-4 text-base font-semibold text-slate-900 dark:text-slate-100">
                    {badge.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {badge.description}
                  </p>
                </div>

                <div className="mt-4 pt-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums dark:text-slate-400">
                    <span>{badge.criteriaLabel}</span>
                    <span className="font-mono font-medium">
                      {badge.progressCurrent}/{badge.progressTarget}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        badge.unlocked
                          ? 'bg-emerald-600 dark:bg-emerald-500'
                          : 'bg-indigo-500 dark:bg-indigo-400'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
