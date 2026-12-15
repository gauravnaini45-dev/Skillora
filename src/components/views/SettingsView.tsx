import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Moon,
  Play,
  RotateCcw,
  ShieldCheck,
  Sun,
  Users,
  XCircle,
} from 'lucide-react';
import { formatCreditCount } from '../../lib/formatters';
import { ThemeMode } from '../../lib/storage';
import {
  runBusinessRuleVerificationSuite,
  VerificationCaseResult,
} from '../../lib/verificationSuite';
import { Member } from '../../types/skillswap';
import { AccessibleModal } from '../ui/AccessibleModal';
import { MemberAvatar } from '../ui/MemberAvatar';

interface SettingsViewProps {
  theme: ThemeMode;
  onToggleTheme: (next: ThemeMode) => void;
  demoMembers: Member[];
  activeMemberId: string;
  memberBalances: Record<string, number>;
  onSwitchMember: (memberId: string) => void;
  onResetDemoData: () => void;
}

export function SettingsView({
  theme,
  onToggleTheme,
  demoMembers,
  activeMemberId,
  memberBalances,
  onSwitchMember,
  onResetDemoData,
}: SettingsViewProps) {
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [testResults, setTestResults] = useState<VerificationCaseResult[] | null>(null);

  const handleRunVerification = () => {
    const results = runBusinessRuleVerificationSuite();
    setTestResults(results);
  };

  const passedCount = testResults ? testResults.filter((r) => r.passed).length : 0;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Settings & Demo Controls
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Switch between demo student profiles, adjust appearance, reset demo data, or run the
          automated business-rule verification suite.
        </p>
      </div>

      {/* Appearance */}
      <section
        aria-labelledby="appearance-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2
          id="appearance-heading"
          className="text-lg font-semibold text-slate-900 dark:text-slate-100"
        >
          Appearance
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Choose between crisp light mode and low-glare dark mode.
        </p>

        <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 p-1.5 dark:border-slate-800 dark:bg-slate-950">
          <button
            type="button"
            onClick={() => onToggleTheme('light')}
            aria-pressed={theme === 'light'}
            className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              theme === 'light'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Sun className="h-4 w-4" aria-hidden="true" />
            <span>Light Mode</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleTheme('dark')}
            aria-pressed={theme === 'dark'}
            className={`inline-flex min-h-10 items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              theme === 'dark'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            <Moon className="h-4 w-4" aria-hidden="true" />
            <span>Dark Mode</span>
          </button>
        </div>
      </section>

      {/* Demo Member Selector */}
      <section
        aria-labelledby="demo-members-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <h2
            id="demo-members-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Demo Member Switcher
          </h2>
        </div>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          No login required for this competition demo. Switch members to inspect shared bookings,
          separate credit wallets, and Mentor Desk ownership live.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {demoMembers.map((member) => {
            const isActive = member.id === activeMemberId;
            return (
              <button
                key={member.id}
                type="button"
                onClick={() => onSwitchMember(member.id)}
                aria-pressed={isActive}
                className={`flex items-start gap-3.5 rounded-xl border p-4 text-left transition-colors ${
                  isActive
                    ? 'border-indigo-600 bg-indigo-50/60 dark:border-indigo-500 dark:bg-indigo-950/35'
                    : 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-950/40 dark:hover:border-indigo-700'
                }`}
              >
                <MemberAvatar member={member} size="md" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-slate-900 dark:text-slate-100">
                      {member.name}
                      {member.rollNumber && (
                        <span className="ml-2 font-mono text-xs font-normal text-slate-500 dark:text-slate-400">
                          Roll No. {member.rollNumber}
                        </span>
                      )}
                    </p>
                    <span className="font-mono text-xs font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                      {formatCreditCount(memberBalances[member.id] ?? 10)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                    {member.roleSummary}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Teaches: {member.primaryTeaching} · Learns: {member.primaryLearning}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Live Automated Verification Suite */}
      <section
        aria-labelledby="verification-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck
                className="h-5 w-5 text-indigo-600 dark:text-indigo-400"
                aria-hidden="true"
              />
              <h2
                id="verification-heading"
                className="text-lg font-semibold text-slate-900 dark:text-slate-100"
              >
                Automated Business-Rule Verification
              </h2>
            </div>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Execute all 9 core booking, credit ledger, overlap, cancellation refund, rating, and
              mentor payout assertions in an isolated sandbox without altering your live demo data.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunVerification}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
            <span>Run Automated Suite</span>
          </button>
        </div>

        {testResults && (
          <div className="mt-5 space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800">
            <p className="text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
              Result: {passedCount} of {testResults.length} scenarios passed
            </p>
            <ul className="divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
              {testResults.map((item) => (
                <li key={item.id} className="flex items-start gap-3 p-3.5 text-sm">
                  {item.passed ? (
                    <CheckCircle2
                      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
                      aria-hidden="true"
                    />
                  ) : (
                    <XCircle
                      className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400"
                      aria-hidden="true"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="font-medium text-slate-900 dark:text-slate-100">
                      <span className="font-mono text-xs text-slate-500">{item.id}</span> ·{' '}
                      {item.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
                      {item.detail}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Storage Transparency & Reset Demo Data */}
      <section
        aria-labelledby="reset-heading"
        className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
      >
        <h2
          id="reset-heading"
          className="text-lg font-semibold text-slate-900 dark:text-slate-100"
        >
          LocalStorage & Reset Demo Data
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          SkillSwap persists demo members, offers, bookings, and transactions in your browser&apos;s
          LocalStorage. Because LocalStorage lives on the client, it does not provide cross-device
          sync or server-side tamper resistance. Resetting restores the clean initial seed dataset.
        </p>
        <div className="mt-5">
          <button
            type="button"
            onClick={() => setConfirmResetOpen(true)}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 transition-colors hover:bg-rose-100 whitespace-nowrap dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset Demo Data</span>
          </button>
        </div>
      </section>

      <AccessibleModal
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        title="Reset All Demo Data?"
        description="This will restore all 4 demo members, 14 initial skill offers, starter bookings, and 10-credit ledger history to their initial state."
      >
        <div className="space-y-5">
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p>
              Any custom skill offers, bookings, cancellations, or ratings created during this demo
              session will be cleared from LocalStorage.
            </p>
          </div>
          <div className="flex justify-end gap-3">
            <button
              type="button"
              onClick={() => setConfirmResetOpen(false)}
              className="min-h-10 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onResetDemoData();
                setConfirmResetOpen(false);
              }}
              className="min-h-10 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
            >
              Yes, Reset Demo Data
            </button>
          </div>
        </div>
      </AccessibleModal>
    </div>
  );
}
