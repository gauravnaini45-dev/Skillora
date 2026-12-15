import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Search,
  SlidersHorizontal,
  Star,
  UserCheck,
} from 'lucide-react';
import { MAX_ACTIVE_BOOKINGS } from '../../data/seedData';
import {
  formatCreditCount,
  formatSessionDate,
  formatSessionTimeRange,
} from '../../lib/formatters';
import {
  getAvailableSlots,
  intervalsOverlap,
  SKILL_CATEGORIES,
  SKILL_LEVELS,
} from '../../lib/skillswapEngine';
import {
  Booking,
  EngineResult,
  Member,
  NavSection,
  SkillCategory,
  SkillLevel,
  SkillOffer,
} from '../../types/skillswap';
import { AccessibleModal } from '../ui/AccessibleModal';
import { EmptyState } from '../ui/EmptyState';
import { MemberAvatar } from '../ui/MemberAvatar';

interface MarketplaceViewProps {
  offers: SkillOffer[];
  members: Member[];
  activeMember: Member;
  activeBalance: number;
  activeBookings: Booking[];
  allMemberActiveSchedule: Booking[];
  onBookSlot: (offerId: string, slotId: string) => EngineResult<Booking>;
  onNavigate: (section: NavSection) => void;
}

type SortOption = 'rating-desc' | 'cost-asc' | 'cost-desc' | 'slots-desc';

export function MarketplaceView({
  offers,
  members,
  activeMember,
  activeBalance,
  activeBookings,
  allMemberActiveSchedule,
  onBookSlot,
  onNavigate,
}: MarketplaceViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'All' | SkillCategory>('All');
  const [selectedLevel, setSelectedLevel] = useState<'All' | SkillLevel>('All');
  const [sortBy, setSortBy] = useState<SortOption>('rating-desc');

  // Booking modal state
  const [selectedOfferId, setSelectedOfferId] = useState<string | null>(null);
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);

  const memberMap = useMemo(() => {
    const map = new Map<string, Member>();
    for (const m of members) map.set(m.id, m);
    return map;
  }, [members]);

  const now = useMemo(() => new Date(), [offers, activeBookings]);

  const filteredOffers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return offers
      .filter((offer) => {
        if (selectedCategory !== 'All' && offer.category !== selectedCategory) return false;
        if (selectedLevel !== 'All' && offer.level !== selectedLevel) return false;
        if (q) {
          const matchesTitle = offer.title.toLowerCase().includes(q);
          const matchesMentor = offer.mentorName.toLowerCase().includes(q);
          const matchesCategory = offer.category.toLowerCase().includes(q);
          if (!matchesTitle && !matchesMentor && !matchesCategory) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'cost-asc') return a.creditCost - b.creditCost;
        if (sortBy === 'cost-desc') return b.creditCost - a.creditCost;
        if (sortBy === 'slots-desc') {
          return getAvailableSlots(b, now).length - getAvailableSlots(a, now).length;
        }
        // rating-desc
        if (b.averageRating !== a.averageRating) return b.averageRating - a.averageRating;
        return a.creditCost - b.creditCost;
      });
  }, [offers, searchQuery, selectedCategory, selectedLevel, sortBy, now]);

  const selectedOffer = useMemo(
    () => offers.find((o) => o.id === selectedOfferId) ?? null,
    [offers, selectedOfferId]
  );

  const openBookingModal = (offer: SkillOffer) => {
    const openSlots = getAvailableSlots(offer);
    setSelectedOfferId(offer.id);
    setSelectedSlotId(openSlots[0]?.id ?? null);
    setBookingError(null);
    setConfirmedBooking(null);
  };

  const closeBookingModal = () => {
    setSelectedOfferId(null);
    setSelectedSlotId(null);
    setBookingError(null);
    setConfirmedBooking(null);
  };

  const handleConfirmBooking = () => {
    if (!selectedOffer || !selectedSlotId) {
      setBookingError('Please select an available time slot first.');
      return;
    }
    const result = onBookSlot(selectedOffer.id, selectedSlotId);
    if (!result.ok) {
      setBookingError(result.error ?? 'Could not complete booking.');
      return;
    }
    setBookingError(null);
    setConfirmedBooking(result.data ?? null);
  };

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('All');
    setSelectedLevel('All');
    setSortBy('rating-desc');
  };

  const hasActiveFilters =
    searchQuery.trim() !== '' || selectedCategory !== 'All' || selectedLevel !== 'All';

  return (
    <div className="space-y-6">
      {/* Header & Balance Context */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Skill Marketplace
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Discover peer-taught sessions across {offers.length} active offers. Spend time credits
            to learn directly from fellow students.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600 tabular-nums dark:text-slate-300">
          <span>
            Balance:{' '}
            <strong className="font-mono font-semibold text-indigo-600 dark:text-indigo-400">
              {formatCreditCount(activeBalance)}
            </strong>
          </span>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            ·
          </span>
          <span>
            Active Bookings:{' '}
            <strong className="font-mono font-semibold text-slate-900 dark:text-slate-100">
              {activeBookings.length}/{MAX_ACTIVE_BOOKINGS}
            </strong>
          </span>
        </div>
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <section
        aria-label="Filter and sort skill offers"
        className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          {/* Search Input */}
          <div className="relative md:col-span-5">
            <label htmlFor="marketplace-search" className="sr-only">
              Search by skill title or mentor name
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="marketplace-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search skills or mentors (e.g. Python, Rahul, Figma)..."
              className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-3 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
            />
          </div>

          {/* Category Filter */}
          <div className="md:col-span-3">
            <label htmlFor="category-filter" className="sr-only">
              Filter by category
            </label>
            <select
              id="category-filter"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as 'All' | SkillCategory)}
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="All">All Categories</option>
              {SKILL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Difficulty Filter */}
          <div className="md:col-span-2">
            <label htmlFor="level-filter" className="sr-only">
              Filter by difficulty
            </label>
            <select
              id="level-filter"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value as 'All' | SkillLevel)}
              className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            >
              <option value="All">All Levels</option>
              {SKILL_LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          {/* Sort Selector */}
          <div className="md:col-span-2">
            <label htmlFor="sort-select" className="sr-only">
              Sort skill offers
            </label>
            <div className="relative">
              <SlidersHorizontal
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <select
                id="sort-select"
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                className="h-11 w-full rounded-xl border border-slate-300 bg-white pr-3 pl-9 text-sm text-slate-900 focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              >
                <option value="rating-desc">Top Rated</option>
                <option value="cost-asc">Credits: Low–High</option>
                <option value="cost-desc">Credits: High–Low</option>
                <option value="slots-desc">Most Open Slots</option>
              </select>
            </div>
          </div>
        </div>

        {/* Interactive Category Quick-Tabs */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Quick difficulty filter">
            {(['All', ...SKILL_LEVELS] as const).map((lvl) => {
              const active = selectedLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setSelectedLevel(lvl)}
                  aria-pressed={active}
                  className={`min-h-9 rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
                  }`}
                >
                  {lvl === 'All' ? 'All Levels' : lvl}
                </button>
              );
            })}
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-500 tabular-nums dark:text-slate-400">
            <span>
              Showing {filteredOffers.length} of {offers.length} skill offers
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Clear filters
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Offers Grid */}
      {filteredOffers.length === 0 ? (
        <EmptyState
          title="No skill offers match your search"
          description="Try broadening your keywords, switching category, or resetting the difficulty filter to explore all peer-taught sessions."
          actionLabel="Reset Filters"
          onAction={clearFilters}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filteredOffers.map((offer) => {
            const mentor = memberMap.get(offer.mentorId);
            const openSlots = getAvailableSlots(offer, now);
            const isOwnOffer = offer.mentorId === activeMember.id;
            const isFullyBooked = openSlots.length === 0;
            const cannotAfford = !isOwnOffer && activeBalance < offer.creditCost;

            return (
              <article
                key={offer.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700"
              >
                <div>
                  {/* Clean Unboxed Metadata Line (Zero-Pill Rule) */}
                  <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-medium text-indigo-600 dark:text-indigo-400">
                      {offer.category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{offer.level}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{offer.duration} min</span>
                  </div>

                  <h2 className="mt-2 text-lg font-semibold leading-snug text-slate-900 dark:text-slate-100">
                    {offer.title}
                  </h2>

                  <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                    {offer.description}
                  </p>

                  {/* Mentor & Rating Row */}
                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-100 pt-4 dark:border-slate-800">
                    <div className="flex min-w-0 items-center gap-2.5">
                      {mentor && <MemberAvatar member={mentor} size="sm" />}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                          {offer.mentorName}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {isOwnOffer ? 'Your Offer' : 'Peer Mentor'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      <Star
                        className={`h-4 w-4 ${
                          offer.ratings.length > 0
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {offer.ratings.length > 0 ? offer.averageRating.toFixed(1) : 'New'}
                      </span>
                      {offer.ratings.length > 0 && (
                        <span className="text-xs font-normal text-slate-500 dark:text-slate-400">
                          ({offer.ratings.length})
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Slot Availability & Action Footer */}
                <div className="mt-5 border-t border-slate-100 pt-4 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                      {formatCreditCount(offer.creditCost)}
                    </span>

                    {isFullyBooked ? (
                      <span className="inline-flex items-center gap-1 font-semibold text-rose-600 dark:text-rose-400">
                        <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Fully Booked</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                        <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>
                          {openSlots.length} {openSlots.length === 1 ? 'slot' : 'slots'} open
                        </span>
                      </span>
                    )}
                  </div>

                  {/* Next Open Slot Preview */}
                  {!isFullyBooked && openSlots[0] && (
                    <p className="mt-1.5 text-xs text-slate-500 tabular-nums dark:text-slate-400">
                      Next open: {formatSessionDate(openSlots[0].startTime)},{' '}
                      {formatSessionTimeRange(openSlots[0].startTime, openSlots[0].endTime)}
                    </p>
                  )}

                  <div className="mt-4">
                    {isOwnOffer ? (
                      <button
                        type="button"
                        onClick={() => onNavigate('mentor-desk')}
                        className="inline-flex min-h-10 w-full items-center justify-center gap-1.5 rounded-xl border border-slate-300 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                      >
                        <UserCheck className="h-4 w-4" aria-hidden="true" />
                        <span>Manage in Mentor Desk</span>
                      </button>
                    ) : isFullyBooked ? (
                      <button
                        type="button"
                        disabled
                        className="inline-flex min-h-10 w-full cursor-not-allowed items-center justify-center rounded-xl border border-slate-200 bg-slate-100 px-4 py-2 text-sm font-medium text-slate-500 whitespace-nowrap dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-400"
                      >
                        Fully Booked
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => openBookingModal(offer)}
                        className={`inline-flex min-h-10 w-full items-center justify-center rounded-xl px-4 py-2 text-sm font-semibold transition-colors whitespace-nowrap ${
                          cannotAfford
                            ? 'border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300'
                            : 'bg-indigo-600 text-white hover:bg-indigo-700'
                        }`}
                      >
                        {cannotAfford
                          ? `View Slots (Needs ${offer.creditCost} Credits)`
                          : 'Select Slot & Book'}
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Session Booking Modal */}
      <AccessibleModal
        isOpen={selectedOffer !== null}
        onClose={closeBookingModal}
        title={confirmedBooking ? 'Booking Confirmed' : selectedOffer?.title ?? 'Book Session'}
        description={
          confirmedBooking
            ? 'Your time slot is reserved and credits have been recorded in your wallet ledger.'
            : selectedOffer
              ? `Mentor: ${selectedOffer.mentorName} · ${selectedOffer.duration} min · ${formatCreditCount(selectedOffer.creditCost)}`
              : undefined
        }
      >
        {selectedOffer && confirmedBooking ? (
          <div className="space-y-5">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900/60 dark:bg-emerald-950/30">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400"
                aria-hidden="true"
              />
              <div className="text-sm">
                <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                  Seat locked in with {confirmedBooking.mentorName}
                </p>
                <p className="mt-0.5 text-emerald-800 dark:text-emerald-300">
                  Booking ID:{' '}
                  <span className="font-mono font-semibold">{confirmedBooking.id}</span>
                </p>
              </div>
            </div>

            <dl className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 p-4 text-sm dark:border-slate-800">
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Date</dt>
                <dd className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                  {formatSessionDate(confirmedBooking.startTime)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Time</dt>
                <dd className="mt-0.5 font-medium text-slate-900 tabular-nums dark:text-slate-100">
                  {formatSessionTimeRange(confirmedBooking.startTime, confirmedBooking.endTime)}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Credits Deducted</dt>
                <dd className="mt-0.5 font-mono font-semibold text-rose-600 tabular-nums dark:text-rose-400">
                  −{confirmedBooking.creditCost} credits
                </dd>
              </div>
              <div>
                <dt className="text-xs text-slate-500 dark:text-slate-400">Updated Balance</dt>
                <dd className="mt-0.5 font-mono font-semibold text-indigo-600 tabular-nums dark:text-indigo-400">
                  {formatCreditCount(activeBalance)}
                </dd>
              </div>
            </dl>

            <div className="flex flex-wrap justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={closeBookingModal}
                className="min-h-10 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Continue Browsing
              </button>
              <button
                type="button"
                onClick={() => {
                  closeBookingModal();
                  onNavigate('sessions');
                }}
                className="min-h-10 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                View My Sessions
              </button>
            </div>
          </div>
        ) : selectedOffer ? (
          <div className="space-y-5">
            {/* Credit & Quota Summary */}
            <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-950">
              <div>
                <span className="text-slate-500 dark:text-slate-400">Your Credit Balance</span>
                <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {activeBalance} → {activeBalance - selectedOffer.creditCost} credits
                </p>
              </div>
              <div>
                <span className="text-slate-500 dark:text-slate-400">Active Booking Limit</span>
                <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                  {activeBookings.length} of {MAX_ACTIVE_BOOKINGS} used
                </p>
              </div>
            </div>

            {/* Slot Picker */}
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Choose an available time slot (next 7 days)
              </p>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Each slot is exclusive to one learner. Cancelled slots ≥2h before start receive a
                100% credit refund.
              </p>

              <div className="mt-3 space-y-2" role="radiogroup" aria-label="Available time slots">
                {selectedOffer.slots
                  .slice()
                  .sort(
                    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
                  )
                  .map((slot) => {
                    const isPast = new Date(slot.startTime).getTime() <= Date.now();
                    const unavailable = slot.isBooked || isPast;
                    const overlaps =
                      !unavailable &&
                      allMemberActiveSchedule.some((b) =>
                        intervalsOverlap(slot.startTime, slot.endTime, b.startTime, b.endTime)
                      );
                    const isSelected = selectedSlotId === slot.id;

                    return (
                      <button
                        key={slot.id}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => {
                          setSelectedSlotId(slot.id);
                          setBookingError(null);
                        }}
                        className={`flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-colors ${
                          isSelected
                            ? 'border-indigo-600 bg-indigo-50/70 dark:border-indigo-500 dark:bg-indigo-950/40'
                            : unavailable
                              ? 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-slate-950/60 dark:text-slate-500'
                              : 'border-slate-200 bg-white hover:border-indigo-300 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-indigo-700'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Clock className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
                          <div>
                            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                              {formatSessionDate(slot.startTime)}
                            </p>
                            <p className="text-xs text-slate-500 tabular-nums dark:text-slate-400">
                              {formatSessionTimeRange(slot.startTime, slot.endTime)}
                            </p>
                          </div>
                        </div>
                        <div className="text-right text-xs font-medium">
                          {slot.isBooked ? (
                            <span className="text-rose-700 dark:text-rose-400">Booked</span>
                          ) : isPast ? (
                            <span className="text-slate-600 dark:text-slate-400">Past</span>
                          ) : overlaps ? (
                            <span className="text-amber-700 dark:text-amber-400">
                              Time conflict
                            </span>
                          ) : (
                            <span className="text-emerald-700 dark:text-emerald-400">Open</span>
                          )}
                        </div>
                      </button>
                    );
                  })}
              </div>
            </div>

            {/* Validation Error Alert */}
            {bookingError && (
              <div
                role="alert"
                className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <p>{bookingError}</p>
              </div>
            )}

            {/* Modal Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-sm font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                <Coins className="h-4 w-4 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                <span>Total: {formatCreditCount(selectedOffer.creditCost)}</span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={closeBookingModal}
                  className="min-h-10 rounded-xl border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmBooking}
                  className="min-h-10 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
                >
                  Confirm Booking
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </AccessibleModal>
    </div>
  );
}
