import { FormEvent, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Plus,
  Star,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  formatCreditCount,
  formatRelativeTimeFromNow,
  formatSessionDate,
  formatSessionTimeRange,
} from '../../lib/formatters';
import {
  getAvailableSlots,
  SKILL_CATEGORIES,
  SKILL_LEVELS,
} from '../../lib/skillswapEngine';
import {
  Booking,
  CreateOfferInput,
  EngineResult,
  SessionDuration,
  SkillCategory,
  SkillLevel,
  SkillOffer,
} from '../../types/skillswap';
import { EmptyState } from '../ui/EmptyState';

interface MentorDeskViewProps {
  myOffers: SkillOffer[];
  mentorBookings: Booking[];
  totalMentorCreditsEarned: number;
  onCreateOffer: (input: CreateOfferInput) => EngineResult<SkillOffer>;
  onCompleteSession: (
    bookingId: string
  ) => EngineResult<{ booking: Booking; creditsEarned: number }>;
}

function getDefaultFutureDateTime(hoursAhead: number): string {
  const d = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
  d.setMinutes(0, 0, 0);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hours = String(d.getHours()).padStart(2, '0');
  const mins = String(d.getMinutes()).padStart(2, '0');
  return `${year}-${month}-${day}T${hours}:${mins}`;
}

export function MentorDeskView({
  myOffers,
  mentorBookings,
  totalMentorCreditsEarned,
  onCreateOffer,
  onCompleteSession,
}: MentorDeskViewProps) {
  const [activeTab, setActiveTab] = useState<'bookings' | 'create' | 'offers'>('bookings');

  // Create offer form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<SkillCategory>('Programming');
  const [level, setLevel] = useState<SkillLevel>('Beginner');
  const [duration, setDuration] = useState<SessionDuration>(60);
  const [creditCost, setCreditCost] = useState<number>(3);
  const [slotInput, setSlotInput] = useState<string>(() => getDefaultFutureDateTime(24));
  const [slots, setSlots] = useState<string[]>([]);
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);

  // Bookings sorted strictly by start time ascending (requirement: sort bookings by start time)
  const sortedMentorBookings = useMemo(() => {
    return [...mentorBookings].sort(
      (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
    );
  }, [mentorBookings]);

  const readyToCompleteCount = useMemo(() => {
    const nowMs = Date.now();
    return sortedMentorBookings.filter(
      (b) => b.status === 'Booked' && new Date(b.startTime).getTime() <= nowMs
    ).length;
  }, [sortedMentorBookings]);

  const handleAddSlot = () => {
    setFormError(null);
    if (!slotInput) {
      setFormError('Pick a date and time before adding a slot.');
      return;
    }
    const parsed = new Date(slotInput);
    if (Number.isNaN(parsed.getTime()) || parsed.getTime() <= Date.now()) {
      setFormError('Time slots must be scheduled in the future.');
      return;
    }
    const iso = parsed.toISOString();
    if (slots.includes(iso)) {
      setFormError('That exact time slot is already in your list.');
      return;
    }
    setSlots((prev) =>
      [...prev, iso].sort((a, b) => new Date(a).getTime() - new Date(b).getTime())
    );
    // Advance picker by 24h for quick multi-slot entry
    setSlotInput(getDefaultFutureDateTime(24 * (slots.length + 2)));
  };

  const handleQuickAddSlots = () => {
    setFormError(null);
    const presets = [24, 48, 72].map((h) => {
      const d = new Date(Date.now() + h * 60 * 60 * 1000);
      d.setMinutes(0, 0, 0);
      return d.toISOString();
    });
    const merged = Array.from(new Set([...slots, ...presets])).sort(
      (a, b) => new Date(a).getTime() - new Date(b).getTime()
    );
    setSlots(merged);
  };

  const handleRemoveSlot = (iso: string) => {
    setSlots((prev) => prev.filter((s) => s !== iso));
  };

  const handlePublishOffer = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);

    const res = onCreateOffer({
      title,
      description,
      category,
      level,
      duration,
      creditCost,
      slotStartTimes: slots,
    });

    if (!res.ok) {
      setFormError(res.error ?? 'Please review your offer details and try again.');
      return;
    }

    setTitle('');
    setDescription('');
    setSlots([]);
    setFormSuccess(
      `Published "${res.data?.title}" with ${res.data?.slots.length} open time slots.`
    );
    setActiveTab('offers');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Mentor Desk
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Publish skill offers, manage learner bookings sorted by start time, and claim credits
            once sessions begin.
          </p>
        </div>

        {/* Segmented Controls */}
        <div
          className="inline-flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900"
          role="tablist"
          aria-label="Mentor Desk sections"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bookings'}
            onClick={() => setActiveTab('bookings')}
            className={`min-h-9 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              activeTab === 'bookings'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`}
          >
            Incoming Bookings ({sortedMentorBookings.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'create'}
            onClick={() => {
              setActiveTab('create');
              setFormSuccess(null);
            }}
            className={`min-h-9 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'create'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`}
          >
            + Create Offer
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'offers'}
            onClick={() => setActiveTab('offers')}
            className={`min-h-9 rounded-lg px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
              activeTab === 'offers'
                ? 'bg-indigo-600 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
            }`}
          >
            My Offers ({myOffers.length})
          </button>
        </div>
      </div>

      {/* Mentor Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Published Offers</p>
          <p className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-100">
            {myOffers.length}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Ready to Mark Completed
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
            {readyToCompleteCount}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Total Teaching Credits Earned
          </p>
          <p className="mt-1 font-mono text-2xl font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
            +{totalMentorCreditsEarned}
          </p>
        </div>
      </div>

      {formSuccess && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/30 dark:text-emerald-300"
        >
          <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>{formSuccess}</span>
        </div>
      )}

      {/* TAB 1: Incoming Bookings (sorted by start time) */}
      {activeTab === 'bookings' && (
        <section aria-label="Bookings on your skill offers" className="space-y-3">
          {sortedMentorBookings.length === 0 ? (
            <EmptyState
              title="No bookings on your skill offers yet"
              description="Publish a skill offer with open time slots so other students can book a session with you and help you earn credits."
              actionLabel="Create Skill Offer"
              onAction={() => setActiveTab('create')}
            />
          ) : (
            sortedMentorBookings.map((booking) => {
              const hasStarted = Date.now() >= new Date(booking.startTime).getTime();
              const isBooked = booking.status === 'Booked';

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
                      <span
                        className={`inline-flex items-center gap-1 font-semibold ${
                          booking.status === 'Completed'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : booking.status === 'Cancelled'
                              ? 'text-slate-500 dark:text-slate-400'
                              : hasStarted
                                ? 'text-emerald-700 dark:text-emerald-400'
                                : 'text-indigo-700 dark:text-indigo-400'
                        }`}
                      >
                        {booking.status === 'Completed' ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : booking.status === 'Cancelled' ? (
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {booking.status === 'Booked' && hasStarted
                            ? 'Booked (Started — Ready to Complete)'
                            : booking.status}
                        </span>
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>Learner: {booking.learnerName}</span>
                    </div>

                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {booking.skillTitle}
                    </h2>

                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 tabular-nums dark:text-slate-400">
                      <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      <span>{formatSessionDate(booking.startTime)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatSessionTimeRange(booking.startTime, booking.endTime)}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatRelativeTimeFromNow(booking.startTime)}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-medium text-indigo-600 dark:text-indigo-400">
                        +{formatCreditCount(booking.creditCost)} on completion
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    {isBooked && (
                      <button
                        type="button"
                        onClick={() => onCompleteSession(booking.id)}
                        className={`inline-flex min-h-10 items-center justify-center rounded-xl px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          hasStarted
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border border-slate-300 bg-slate-50 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {hasStarted
                          ? `Mark Completed (+${booking.creditCost} cr)`
                          : 'Mark Completed (Starts Later)'}
                      </button>
                    )}

                    {booking.status === 'Completed' && (
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        <span>+{formatCreditCount(booking.creditCost)} credited</span>
                      </span>
                    )}

                    {booking.status === 'Cancelled' && (
                      <span className="text-xs text-slate-500 dark:text-slate-400">
                        Cancelled by learner
                      </span>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* TAB 2: Create Skill Offer Form */}
      {activeTab === 'create' && (
        <section
          aria-labelledby="create-offer-heading"
          className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2
            id="create-offer-heading"
            className="text-lg font-semibold text-slate-900 dark:text-slate-100"
          >
            Publish a New Skill Offer
          </h2>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Every detail is validated before publishing. Credits are awarded to your wallet once a
            booked session starts and you mark it Completed.
          </p>

          <form onSubmit={handlePublishOffer} noValidate className="mt-6 space-y-5">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              <div className="md:col-span-2">
                <label
                  htmlFor="offer-title"
                  className="block text-sm font-medium text-slate-900 dark:text-slate-100"
                >
                  Skill Title <span className="text-rose-600">*</span>
                </label>
                <input
                  id="offer-title"
                  type="text"
                  required
                  maxLength={90}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Data Structures & Recursion in Python"
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div className="md:col-span-2">
                <label
                  htmlFor="offer-description"
                  className="block text-sm font-medium text-slate-900 dark:text-slate-100"
                >
                  What learners will accomplish <span className="text-rose-600">*</span>
                </label>
                <textarea
                  id="offer-description"
                  rows={3}
                  required
                  maxLength={320}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the hands-on exercise or takeaway students get from this session..."
                  className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>

              <div>
                <label
                  htmlFor="offer-category"
                  className="block text-sm font-medium text-slate-900 dark:text-slate-100"
                >
                  Category
                </label>
                <select
                  id="offer-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as SkillCategory)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {SKILL_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="offer-level"
                  className="block text-sm font-medium text-slate-900 dark:text-slate-100"
                >
                  Skill Level
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                >
                  {SKILL_LEVELS.map((l) => (
                    <option key={l} value={l}>
                      {l}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <span className="block text-sm font-medium text-slate-900 dark:text-slate-100">
                  Duration
                </span>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {([30, 60] as const).map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setDuration(mins)}
                      aria-pressed={duration === mins}
                      className={`min-h-11 rounded-xl border text-sm font-medium transition-colors ${
                        duration === mins
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-300'
                          : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300'
                      }`}
                    >
                      {mins} minutes
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="offer-credits"
                  className="block text-sm font-medium text-slate-900 dark:text-slate-100"
                >
                  Credit Cost (1–5 credits)
                </label>
                <input
                  id="offer-credits"
                  type="number"
                  min={1}
                  max={5}
                  step={1}
                  value={creditCost}
                  onChange={(e) => setCreditCost(Number(e.target.value))}
                  className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 font-mono text-sm text-slate-900 tabular-nums dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Available Time Slots Builder */}
            <div className="border-t border-slate-200 pt-5 dark:border-slate-800">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <label
                    htmlFor="slot-datetime"
                    className="block text-sm font-semibold text-slate-900 dark:text-slate-100"
                  >
                    Available Time Slots <span className="text-rose-600">*</span>
                  </label>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Add at least one future time slot for peers to book.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleQuickAddSlots}
                  className="text-xs font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  + Quick-add 3 upcoming slots
                </button>
              </div>

              <div className="mt-3 flex flex-col gap-2.5 sm:flex-row">
                <input
                  id="slot-datetime"
                  type="datetime-local"
                  value={slotInput}
                  onChange={(e) => setSlotInput(e.target.value)}
                  className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
                <button
                  type="button"
                  onClick={handleAddSlot}
                  className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-indigo-600 bg-white px-4 py-2 text-sm font-semibold text-indigo-600 transition-colors hover:bg-indigo-50 whitespace-nowrap shrink-0 dark:border-indigo-500 dark:bg-slate-900 dark:text-indigo-400 dark:hover:bg-indigo-950/40"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Add Slot</span>
                </button>
              </div>

              {slots.length > 0 && (
                <ul className="mt-3 divide-y divide-slate-200 rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-800">
                  {slots.map((iso) => {
                    const endIso = new Date(
                      new Date(iso).getTime() + duration * 60 * 1000
                    ).toISOString();
                    return (
                      <li
                        key={iso}
                        className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
                      >
                        <span className="tabular-nums text-slate-700 dark:text-slate-300">
                          {formatSessionDate(iso)} · {formatSessionTimeRange(iso, endIso)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleRemoveSlot(iso)}
                          aria-label={`Remove slot on ${formatSessionDate(iso)}`}
                          className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {formError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{formError}</p>
              </div>
            )}

            <div className="flex justify-end gap-3 border-t border-slate-200 pt-5 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setActiveTab('bookings')}
                className="min-h-11 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="min-h-11 rounded-xl bg-indigo-600 px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                Publish Skill Offer
              </button>
            </div>
          </form>
        </section>
      )}

      {/* TAB 3: My Published Offers */}
      {activeTab === 'offers' && (
        <section aria-label="Your published skill offers" className="space-y-3">
          {myOffers.length === 0 ? (
            <EmptyState
              title="You have not published any skill offers yet"
              description="Share a topic you enjoy teaching to start earning time credits."
              actionLabel="Create First Offer"
              onAction={() => setActiveTab('create')}
            />
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {myOffers.map((offer) => {
                const openCount = getAvailableSlots(offer).length;
                const bookedCount = offer.slots.filter((s) => s.isBooked).length;
                return (
                  <article
                    key={offer.id}
                    className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                      <span>
                        {offer.category} · {offer.level} · {offer.duration} min
                      </span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                        {formatCreditCount(offer.creditCost)}
                      </span>
                    </div>
                    <h2 className="mt-2 text-base font-semibold text-slate-900 dark:text-slate-100">
                      {offer.title}
                    </h2>
                    <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
                      {offer.description}
                    </p>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-600 tabular-nums dark:border-slate-800 dark:text-slate-400">
                      <span>
                        {openCount} open · {bookedCount} booked
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-slate-800 dark:text-slate-200">
                        <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                        <span>
                          {offer.ratings.length > 0
                            ? `${offer.averageRating.toFixed(1)} (${offer.ratings.length})`
                            : 'No ratings yet'}
                        </span>
                      </span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
