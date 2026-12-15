import { useState } from 'react';
import { Award, Star, Trophy } from 'lucide-react';
import { LeaderboardEntry } from '../../lib/skillswapEngine';
import { MemberAvatar } from '../ui/MemberAvatar';

interface LeaderboardViewProps {
  activeMemberId: string;
  topMentors: LeaderboardEntry[];
  topLearners: LeaderboardEntry[];
}

export function LeaderboardView({
  activeMemberId,
  topMentors,
  topLearners,
}: LeaderboardViewProps) {
  const [mode, setMode] = useState<'mentors' | 'learners'>('mentors');
  const rows = mode === 'mentors' ? topMentors : topLearners;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Community Leaderboard
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Live peer rankings calculated from completed sessions and XP across fictional demo
            members. Complete sessions to climb in real time.
          </p>
        </div>

        <div
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
          role="tablist"
          aria-label="Leaderboard categories"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'mentors'}
            onClick={() => setMode('mentors')}
            className={`min-h-9 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'mentors'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`}
          >
            Top Mentors
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'learners'}
            onClick={() => setMode('learners')}
            className={`min-h-9 rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'learners'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`}
          >
            Top Learners
          </button>
        </div>
      </div>

      {/* Top 3 Spotlight Row */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {rows.slice(0, 3).map((entry, idx) => {
          const isMe = entry.member.id === activeMemberId;
          return (
            <article
              key={entry.member.id}
              className={`rounded-2xl border p-5 ${
                isMe
                  ? 'border-indigo-400 bg-indigo-50/50 dark:border-indigo-600 dark:bg-indigo-950/30'
                  : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                  <Trophy className="h-4 w-4" aria-hidden="true" />
                  <span>Rank #{idx + 1}</span>
                </span>
                <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  {entry.levelName}
                </span>
              </div>

              <div className="mt-4 flex items-center gap-3">
                <MemberAvatar member={entry.member} size="md" />
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold text-slate-900 dark:text-slate-100">
                    {entry.member.name} {isMe ? '(You)' : ''}
                  </h2>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {entry.member.roleSummary}
                  </p>
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-3 text-xs dark:border-slate-800">
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">Total XP</dt>
                  <dd className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {entry.totalXp}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500 dark:text-slate-400">
                    {mode === 'mentors' ? 'Sessions Taught' : 'Sessions Learned'}
                  </dt>
                  <dd className="mt-0.5 font-mono text-base font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {mode === 'mentors' ? entry.teachingSessions : entry.learningSessions}
                  </dd>
                </div>
              </dl>
            </article>
          );
        })}
      </div>

      {/* Full Standings Table */}
      <section
        aria-label="Full leaderboard standings"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="overflow-x-auto">
          <table className="w-full min-w-[600px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                <th scope="col" className="px-5 py-3">
                  Rank
                </th>
                <th scope="col" className="px-5 py-3">
                  Member
                </th>
                <th scope="col" className="px-5 py-3">
                  Level
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  {mode === 'mentors' ? 'Taught' : 'Learned'}
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Completed
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  {mode === 'mentors' ? 'Mentor Rating' : 'Credits Earned'}
                </th>
                <th scope="col" className="px-5 py-3 text-right">
                  Total XP
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {rows.map((entry, idx) => {
                const isMe = entry.member.id === activeMemberId;
                return (
                  <tr
                    key={entry.member.id}
                    className={
                      isMe
                        ? 'bg-indigo-50/40 dark:bg-indigo-950/20'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                    }
                  >
                    <td className="px-5 py-3.5 font-mono text-xs font-semibold text-slate-600 tabular-nums dark:text-slate-400">
                      #{idx + 1}
                    </td>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <MemberAvatar member={entry.member} size="sm" />
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            {entry.member.name}
                            {isMe && (
                              <span className="ml-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400">
                                (Active)
                              </span>
                            )}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {entry.member.roleSummary}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                      <span className="inline-flex items-center gap-1.5">
                        <Award className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                        <span>{entry.levelName}</span>
                      </span>
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm font-medium text-slate-900 tabular-nums dark:text-slate-100">
                      {mode === 'mentors' ? entry.teachingSessions : entry.learningSessions}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm text-slate-600 tabular-nums dark:text-slate-400">
                      {entry.completedSessions}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm text-slate-700 tabular-nums dark:text-slate-300">
                      {mode === 'mentors' ? (
                        entry.averageMentorRating !== null ? (
                          <span className="inline-flex items-center justify-end gap-1">
                            <Star
                              className="h-3.5 w-3.5 fill-amber-400 text-amber-400"
                              aria-hidden="true"
                            />
                            <span>{entry.averageMentorRating.toFixed(1)}</span>
                          </span>
                        ) : (
                          '—'
                        )
                      ) : (
                        `+${entry.creditsEarned} cr`
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right font-mono text-sm font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                      {entry.totalXp} XP
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
