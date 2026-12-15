import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Star,
  XCircle,
} from 'lucide-react';
import {
  formatCreditCount,
  formatSessionDate,
  formatSessionTimeRange,
} from '../../lib/formatters';
import { getCancellationPreview } from '../../lib/skillswapEngine';
import { Booking, BookingStatus, EngineResult, NavSection } from '../../types/skillswap';
import { AccessibleModal } from '../ui/AccessibleModal';
import { EmptyState } from '../ui/EmptyState';

interface MySessionsViewProps {
  bookings: Booking[];
  onCancelBooking: (
    bookingId: string
  ) => EngineResult<{ booking: Booking; refundCredits: number; refundPercentage: 100 | 50 }>;
  onRateBooking: (
    bookingId: string,
    rating: number,
    comment: string
  ) => EngineResult<{ booking: Booking; updatedAverageRating: number }>;
  onNavigate: (section: NavSection) => void;
}

export function MySessionsView({
  bookings,
  onCancelBooking,
  onRateBooking,
  onNavigate,
}: MySessionsViewProps) {
  const [statusFilter, setStatusFilter] = useState<'All' | BookingStatus>('All');
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null);
  const [cancelError, setCancelError] = useState<string | null>(null);

  const [rateTarget, setRateTarget] = useState<Booking | null>(null);
  const [selectedStars, setSelectedStars] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState('');
  const [rateError, setRateError] = useState<string | null>(null);

  const sortedBookings = useMemo(() => {
    return bookings
      .filter((b) => (statusFilter === 'All' ? true : b.status === statusFilter))
      .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  }, [bookings, statusFilter]);

  const counts = useMemo(
    () => ({
      All: bookings.length,
      Booked: bookings.filter((b) => b.status === 'Booked').length,
      Completed: bookings.filter((b) => b.status === 'Completed').length,
      Cancelled: bookings.filter((b) => b.status === 'Cancelled').length,
    }),
    [bookings]
  );

  const cancelPreview = useMemo(
    () => (cancelTarget ? getCancellationPreview(cancelTarget, new Date()) : null),
    [cancelTarget]
  );

  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    const res = onCancelBooking(cancelTarget.id);
    if (!res.ok) {
      setCancelError(res.error ?? 'Could not cancel booking.');
      return;
    }
    setCancelTarget(null);
    setCancelError(null);
  };

  const handleConfirmRating = () => {
    if (!rateTarget) return;
    const res = onRateBooking(rateTarget.id, selectedStars, reviewComment);
    if (!res.ok) {
      setRateError(res.error ?? 'Could not submit rating.');
      return;
    }
    setRateTarget(null);
    setReviewComment('');
    setSelectedStars(5);
    setRateError(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            My Sessions
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track your booked lessons, cancel with automatic refund calculation, and rate completed
            sessions.
          </p>
        </div>

        {/* Segmented Status Tabs */}
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
          role="tablist"
          aria-label="Filter sessions by status"
        >
          {(['All', 'Booked', 'Completed', 'Cancelled'] as const).map((tab) => {
            const active = statusFilter === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab)}
                className={`min-h-9 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                }`}
              >
                {tab} ({counts[tab]})
              </button>
            );
          })}
        </div>
      </div>

      {/* Refund Policy Callout (clean hairline container, no thick left accent border) */}
      <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <strong className="font-semibold text-slate-900 dark:text-slate-200">
          Fair Cancellation Policy:
        </strong>{' '}
        Cancel at least 2 hours before start for a <strong>100% credit refund</strong>. Cancelling
        less than 2 hours before start returns <strong>50% rounded down</strong> (e.g., 3 credits →
        1 credit) and immediately releases the slot for other peers.
      </div>

      {sortedBookings.length === 0 ? (
        <EmptyState
          title={
            statusFilter === 'All'
              ? 'You have not booked any sessions yet'
              : `No ${statusFilter.toLowerCase()} sessions`
          }
          description="Explore the Skill Marketplace to book a live peer learning session using your time credits."
          actionLabel="Explore Marketplace"
          onAction={() => onNavigate('marketplace')}
        />
      ) : (
        <div className="space-y-3">
          {sortedBookings.map((booking) => {
            const statusIcon =
              booking.status === 'Booked' ? (
                <Clock className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              ) : booking.status === 'Completed' ? (
                <CheckCircle2
                  className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
              ) : (
                <XCircle className="h-4 w-4 text-slate-500 dark:text-slate-400" aria-hidden="true" />
              );

            const statusTextColor =
              booking.status === 'Booked'
                ? 'text-indigo-700 dark:text-indigo-300'
                : booking.status === 'Completed'
                  ? 'text-emerald-700 dark:text-emerald-300'
                  : 'text-slate-600 dark:text-slate-400';

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300">
                      {booking.id}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className={`inline-flex items-center gap-1 font-semibold ${statusTextColor}`}>
                      {statusIcon}
                      <span>{booking.status}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Mentor: {booking.mentorName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {formatCreditCount(booking.creditCost)}
                    </span>
                  </div>

                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    {booking.skillTitle}
                  </h2>

                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>{formatSessionDate(booking.startTime)}</span>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatSessionTimeRange(booking.startTime, booking.endTime)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{booking.duration} min</span>
                  </div>

                  {booking.status === 'Cancelled' && booking.refundCredits !== undefined && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Refunded {formatCreditCount(booking.refundCredits)} (
                      {booking.refundPercentage}% policy) · Slot released to marketplace
                    </p>
                  )}

                  {booking.rating !== undefined && (
                    <p className="text-xs text-amber-700 dark:text-amber-300">
                      Your rating: ★ {booking.rating}/5
                      {booking.reviewComment ? ` — "${booking.reviewComment}"` : ''}
                    </p>
                  )}
                </div>

                {/* Contextual Actions */}
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  {booking.status === 'Booked' && (
                    <button
                      type="button"
                      onClick={() => {
                        setCancelTarget(booking);
                        setCancelError(null);
                      }}
                      className="inline-flex min-h-10 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 whitespace-nowrap dark:border-rose-900/70 dark:bg-rose-950/40 dark:text-rose-300 dark:hover:bg-rose-950/70"
                    >
                      Cancel Session
                    </button>
                  )}

                  {booking.status === 'Completed' && booking.rating === undefined && (
                    <button
                      type="button"
                      onClick={() => {
                        setRateTarget(booking);
                        setSelectedStars(5);
                        setReviewComment('');
                        setRateError(null);
                      }}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-indigo-700 whitespace-nowrap"
                    >
                      <Star className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Rate Session (+10 XP)</span>
                    </button>
                  )}

                  {booking.status === 'Completed' && booking.rating !== undefined && (
                    <span className="inline-flex min-h-10 items-center gap-1.5 px-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                      <span>Rated {booking.rating}/5</span>
                    </span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Cancel Session Confirmation Modal */}
      <AccessibleModal
        isOpen={cancelTarget !== null}
        onClose={() => setCancelTarget(null)}
        title="Cancel Booked Session"
        description={
          cancelTarget
            ? `${cancelTarget.skillTitle} with ${cancelTarget.mentorName} (${cancelTarget.id})`
            : undefined
        }
      >
        {cancelTarget && cancelPreview && (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-semibold">
                  Refund preview: +{formatCreditCount(cancelPreview.refundCredits)} (
                  {cancelPreview.refundPercentage}%)
                </p>
                <p className="mt-1 text-xs leading-relaxed">{cancelPreview.policySummary}</p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Original Cost</dt>
                <dd className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {formatCreditCount(cancelTarget.creditCost)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Credits Refunded</dt>
                <dd className="mt-0.5 font-mono font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
                  +{formatCreditCount(cancelPreview.refundCredits)}
                </dd>
              </div>
            </dl>

            {cancelError && (
              <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
                {cancelError}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                className="min-h-10 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Keep Booking
              </button>
              <button
                type="button"
                onClick={handleConfirmCancel}
                className="min-h-10 rounded-xl bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
              >
                Confirm Cancellation
              </button>
            </div>
          </div>
        )}
      </AccessibleModal>

      {/* Rate Completed Session Modal */}
      <AccessibleModal
        isOpen={rateTarget !== null}
        onClose={() => setRateTarget(null)}
        title="Rate Completed Session"
        description={
          rateTarget
            ? `How was "${rateTarget.skillTitle}" with ${rateTarget.mentorName}? You can rate each completed session once.`
            : undefined
        }
      >
        {rateTarget && (
          <div className="space-y-5">
            <fieldset>
              <legend className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Select rating (1 to 5 stars)
              </legend>
              <div className="mt-3 flex items-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => {
                  const active = star <= selectedStars;
                  return (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setSelectedStars(star)}
                      aria-label={`Rate ${star} out of 5 stars`}
                      aria-pressed={selectedStars === star}
                      className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border transition-colors ${
                        active
                          ? 'border-amber-400 bg-amber-50 text-amber-500 dark:border-amber-600 dark:bg-amber-950/40'
                          : 'border-slate-200 bg-white text-slate-300 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-600'
                      }`}
                    >
                      <Star
                        className={`h-5 w-5 ${active ? 'fill-amber-400 text-amber-400' : ''}`}
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
                <span className="ml-2 font-mono text-sm font-semibold text-slate-700 tabular-nums dark:text-slate-300">
                  {selectedStars}/5
                </span>
              </div>
            </fieldset>

            <div>
              <label
                htmlFor="session-review-note"
                className="block text-sm font-medium text-slate-900 dark:text-slate-100"
              >
                Short feedback for {rateTarget.mentorName} (optional)
              </label>
              <textarea
                id="session-review-note"
                rows={3}
                maxLength={280}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="What clicked for you during this session?"
                className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
            </div>

            {rateError && (
              <p role="alert" className="text-sm font-medium text-rose-600 dark:text-rose-400">
                {rateError}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setRateTarget(null)}
                className="min-h-10 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRating}
                className="min-h-10 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
              >
                Submit Rating
              </button>
            </div>
          </div>
        )}
      </AccessibleModal>
    </div>
  );
}
