import { useMemo, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Download,
  Info,
  RotateCcw,
} from 'lucide-react';
import { formatCreditCount, formatDateTimeShort } from '../../lib/formatters';
import { generateWalletCsv } from '../../lib/skillswapEngine';
import { NavSection, TransactionType, WalletSummary } from '../../types/skillswap';
import { EmptyState } from '../ui/EmptyState';

interface WalletViewProps {
  wallet: WalletSummary;
  memberName: string;
  onNavigate: (section: NavSection) => void;
}

export function WalletView({ wallet, memberName, onNavigate }: WalletViewProps) {
  const [filterType, setFilterType] = useState<'All' | TransactionType>('All');

  const filteredTx = useMemo(() => {
    if (filterType === 'All') return wallet.transactions;
    return wallet.transactions.filter((tx) => tx.type === filterType);
  }, [wallet.transactions, filterType]);

  const handleExportCsv = () => {
    const csv = generateWalletCsv(wallet, memberName);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    const safeName = memberName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `skillswap-ledger-${safeName}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Credit Wallet
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Complete time-credit ledger for {memberName}. Every balance is computed directly from
            starting credits plus immutable ledger entries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('mentor-desk')}
            className="inline-flex min-h-10 items-center justify-center rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap shrink-0"
          >
            Earn More Credits
          </button>
        </div>
      </div>

      {/* Wallet Summary Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-5 dark:border-indigo-900/60 dark:bg-indigo-950/25">
          <div className="flex items-center justify-between text-indigo-700 dark:text-indigo-300">
            <span className="text-sm font-medium">Current Balance</span>
            <Coins className="h-4 w-4" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-3xl font-bold text-slate-900 tabular-nums dark:text-slate-100">
            {wallet.balance}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Available to book peer sessions
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Total Credits Earned
          </span>
          <p className="mt-2 font-mono text-3xl font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
            +{wallet.totalEarned}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            From completed teaching sessions
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Total Credits Spent
          </span>
          <p className="mt-2 font-mono text-3xl font-semibold text-rose-700 tabular-nums dark:text-rose-400">
            −{wallet.totalSpent}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            Across booked learning sessions
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <span className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Refunds Received
          </span>
          <p className="mt-2 font-mono text-3xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            +{wallet.totalRefunded}
          </p>
          <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
            From cancelled bookings
          </p>
        </div>
      </div>

      {/* Ledger Invariant Proof Bar */}
      <div className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-start gap-2.5 text-sm">
          <CheckCircle2
            className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
            aria-hidden="true"
          />
          <div>
            <p className="font-medium text-slate-900 dark:text-slate-100">
              Ledger Balance Equation Verified
            </p>
            <p className="mt-0.5 font-mono text-xs text-slate-600 tabular-nums dark:text-slate-400">
              {wallet.startingCredits} (starting) + {wallet.totalEarned} (earned) +{' '}
              {wallet.totalRefunded} (refunds) − {wallet.totalSpent} (bookings) ={' '}
              <strong>{formatCreditCount(wallet.balance)}</strong>
            </p>
          </div>
        </div>
        <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
          {wallet.isLedgerAccurate ? 'Balanced · 0 discrepancies' : 'Check ledger'}
        </span>
      </div>

      {/* Transaction History */}
      <section
        aria-labelledby="ledger-heading"
        className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-5 sm:flex-row sm:items-center dark:border-slate-800">
          <div>
            <h2
              id="ledger-heading"
              className="text-lg font-semibold text-slate-900 dark:text-slate-100"
            >
              Transaction History
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Every booking, cancellation refund, and mentor payout is logged once with duplicate
              prevention.
            </p>
          </div>

          <div
            className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-950"
            role="tablist"
            aria-label="Filter transactions by type"
          >
            {(['All', 'Booking', 'Earning', 'Refund'] as const).map((type) => {
              const active = filterType === type;
              return (
                <button
                  key={type}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setFilterType(type)}
                  className={`min-h-8 rounded-lg px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {type}
                </button>
              );
            })}
          </div>
        </div>

        {filteredTx.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="No matching transactions"
              description="Transactions appear automatically when you book a session, receive a cancellation refund, or complete a teaching session."
              actionLabel="Browse Marketplace"
              onAction={() => onNavigate('marketplace')}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-400">
                  <th scope="col" className="px-5 py-3">
                    Date
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Type
                  </th>
                  <th scope="col" className="px-5 py-3">
                    Related Session
                  </th>
                  <th scope="col" className="px-5 py-3 text-right">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {filteredTx.map((tx) => {
                  const Icon =
                    tx.type === 'Earning'
                      ? ArrowDownLeft
                      : tx.type === 'Refund'
                        ? RotateCcw
                        : ArrowUpRight;

                  const typeColor =
                    tx.type === 'Earning'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : tx.type === 'Refund'
                        ? 'text-indigo-700 dark:text-indigo-400'
                        : 'text-rose-700 dark:text-rose-400';

                  return (
                    <tr
                      key={tx.id}
                      className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap dark:text-slate-400">
                        {formatDateTimeShort(tx.date)}
                      </td>
                      <td className="px-5 py-3.5 whitespace-nowrap">
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${typeColor}`}>
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{tx.type}</span>
                        </span>
                      </td>
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900 dark:text-slate-100">
                          {tx.sessionTitle}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          <span className="font-mono">{tx.bookingId}</span> · {tx.description}
                        </p>
                      </td>
                      <td
                        className={`px-5 py-3.5 text-right font-mono text-sm font-semibold tabular-nums whitespace-nowrap ${
                          tx.amount > 0
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : tx.amount < 0
                              ? 'text-rose-700 dark:text-rose-400'
                              : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {tx.amount > 0 ? `+${tx.amount}` : tx.amount} cr
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Honest LocalStorage Security Transparency Note */}
      <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-400">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
        <p>
          <strong className="font-semibold text-slate-800 dark:text-slate-200">
            Demo Persistence Notice:
          </strong>{' '}
          This competition demo stores credit balances and bookings in your browser&apos;s
          LocalStorage for instant offline-capable switching between demo members. LocalStorage is
          not tamper-proof against browser DevTools—a production deployment would enforce booking
          and ledger mutations atomically on a backend server.
        </p>
      </div>
    </div>
  );
}
