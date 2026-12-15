import { MAX_ACTIVE_BOOKINGS, STARTING_CREDITS } from '../data/seedData';
import {
  AchievementStatus,
  Booking,
  CancellationPreview,
  CreateOfferInput,
  EngineResult,
  LedgerTransaction,
  LevelInfo,
  LevelName,
  Member,
  MemberGamification,
  SkillCategory,
  SkillLevel,
  SkillOffer,
  SkillSwapState,
  TimeSlot,
  WalletSummary,
} from '../types/skillswap';

export const SKILL_CATEGORIES: SkillCategory[] = [
  'Programming',
  'Design',
  'Web Development',
  'Data & Analytics',
  'Mobile & Cloud',
  'Career & Communication',
];

export const SKILL_LEVELS: SkillLevel[] = ['Beginner', 'Intermediate', 'Advanced'];

export const XP_REWARDS = {
  LEARNING_COMPLETED: 50,
  TEACHING_COMPLETED: 75,
  POSITIVE_MENTOR_RATING: 25,
  SUBMIT_REVIEW: 10,
} as const;

export const LEVELS: { name: LevelName; minXp: number }[] = [
  { name: 'Beginner', minXp: 0 },
  { name: 'Explorer', minXp: 150 },
  { name: 'Skilled Learner', minXp: 350 },
  { name: 'Expert', minXp: 650 },
  { name: 'Master', minXp: 1050 },
  { name: 'Grandmaster', minXp: 1600 },
];

export function sanitizeText(value: string, maxLength = 240): string {
  return value
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function generateUniqueId(prefix: string, existingIds: Set<string>): string {
  let candidate = '';
  let attempt = 0;
  do {
    const num = Math.floor(100000 + Math.random() * 900000);
    candidate = `${prefix}-${num}`;
    attempt += 1;
  } while (existingIds.has(candidate) && attempt < 50);

  if (existingIds.has(candidate)) {
    candidate = `${prefix}-${Date.now().toString(36).toUpperCase()}`;
  }
  return candidate;
}

export function getMemberById(state: SkillSwapState, memberId: string): Member | undefined {
  return state.members.find((m) => m.id === memberId);
}

export function getAvailableSlots(offer: SkillOffer, now: Date = new Date()): TimeSlot[] {
  const nowMs = now.getTime();
  return offer.slots
    .filter((slot) => !slot.isBooked && new Date(slot.startTime).getTime() > nowMs)
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
}

export function getMemberWalletSummary(state: SkillSwapState, memberId: string): WalletSummary {
  const transactions = state.transactions
    .filter((t) => t.memberId === memberId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  let totalEarned = 0;
  let totalSpent = 0;
  let totalRefunded = 0;
  let netLedgerDelta = 0;

  for (const tx of transactions) {
    netLedgerDelta += tx.amount;
    if (tx.type === 'Earning') {
      totalEarned += tx.amount;
    } else if (tx.type === 'Booking') {
      totalSpent += Math.abs(tx.amount);
    } else if (tx.type === 'Refund') {
      totalRefunded += tx.amount;
    }
  }

  const balance = STARTING_CREDITS + netLedgerDelta;
  const recomputed = STARTING_CREDITS + totalEarned + totalRefunded - totalSpent;

  return {
    memberId,
    startingCredits: STARTING_CREDITS,
    balance,
    totalEarned,
    totalSpent,
    totalRefunded,
    netLedgerDelta,
    isLedgerAccurate: balance === recomputed,
    transactions,
  };
}

export function getMemberBalance(state: SkillSwapState, memberId: string): number {
  return getMemberWalletSummary(state, memberId).balance;
}

export function getActiveLearnerBookings(state: SkillSwapState, learnerId: string): Booking[] {
  return state.bookings.filter((b) => b.learnerId === learnerId && b.status === 'Booked');
}

export function intervalsOverlap(
  startA: string | Date,
  endA: string | Date,
  startB: string | Date,
  endB: string | Date
): boolean {
  const aStart = new Date(startA).getTime();
  const aEnd = new Date(endA).getTime();
  const bStart = new Date(startB).getTime();
  const bEnd = new Date(endB).getTime();
  return aStart < bEnd && bStart < aEnd;
}

function appendTransactionSafely(
  transactions: LedgerTransaction[],
  nextTx: LedgerTransaction
): { ok: boolean; transactions: LedgerTransaction[] } {
  const duplicate = transactions.some((tx) => tx.idempotencyKey === nextTx.idempotencyKey);
  if (duplicate) {
    return { ok: false, transactions };
  }
  return { ok: true, transactions: [nextTx, ...transactions] };
}

/**
 * MODULE C: SESSION BOOKING
 * Enforces all 5 mandatory rules plus duplicate-booking & idempotent ledger guards.
 */
export function bookSession(
  state: SkillSwapState,
  learnerId: string,
  offerId: string,
  slotId: string,
  now: Date = new Date()
): EngineResult<Booking> {
  const learner = getMemberById(state, learnerId);
  if (!learner) {
    return { ok: false, code: 'INVALID_MEMBER', error: 'Selected member account was not found.', state };
  }

  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, code: 'OFFER_NOT_FOUND', error: 'This skill offer no longer exists.', state };
  }

  // Rule 5: Block booking your own offer
  if (offer.mentorId === learnerId) {
    return {
      ok: false,
      code: 'OWN_OFFER',
      error: 'You cannot book your own skill offer. Switch to another member or choose a peer mentor.',
      state,
    };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, code: 'SLOT_NOT_FOUND', error: 'Selected time slot could not be found.', state };
  }

  // Rule 2: Block already-booked or past slots
  if (slot.isBooked || new Date(slot.startTime).getTime() <= now.getTime()) {
    return {
      ok: false,
      code: 'SLOT_UNAVAILABLE',
      error: 'This time slot is already booked or has already passed. Please select an open upcoming slot.',
      state,
    };
  }

  // Duplicate booking prevention on same slot
  const duplicateBooking = state.bookings.some(
    (b) => b.slotId === slotId && b.status === 'Booked'
  );
  if (duplicateBooking) {
    return {
      ok: false,
      code: 'DUPLICATE_BOOKING',
      error: 'This time slot already has an active reservation.',
      state,
    };
  }

  // Rule 3: Block bookings when learner already has 3 active bookings
  const activeBookings = getActiveLearnerBookings(state, learnerId);
  if (activeBookings.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      code: 'MAX_ACTIVE_BOOKINGS',
      error: `Active booking limit reached (${activeBookings.length}/${MAX_ACTIVE_BOOKINGS}). Complete or cancel an upcoming session before booking another.`,
      state,
    };
  }

  // Rule 1: Block booking if learner has insufficient credits
  const currentBalance = getMemberBalance(state, learnerId);
  if (currentBalance < offer.creditCost) {
    return {
      ok: false,
      code: 'INSUFFICIENT_CREDITS',
      error: `Insufficient credits. This session requires ${offer.creditCost} credits, but your balance is ${currentBalance} credits. Teach a session to earn more.`,
      state,
    };
  }

  // Rule 4: Block overlapping sessions (checks learner's active bookings AND active sessions they mentor)
  const conflictingSession = state.bookings.find(
    (b) =>
      b.status === 'Booked' &&
      (b.learnerId === learnerId || b.mentorId === learnerId) &&
      intervalsOverlap(slot.startTime, slot.endTime, b.startTime, b.endTime)
  );
  if (conflictingSession) {
    return {
      ok: false,
      code: 'OVERLAPPING_SESSION',
      error: `Time conflict: this slot overlaps with "${conflictingSession.skillTitle}" (${conflictingSession.id}). Choose a non-overlapping time.`,
      state,
    };
  }

  const bookingId = generateUniqueId(
    'SW',
    new Set(state.bookings.map((b) => b.id))
  );

  const newBooking: Booking = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    skillTitle: offer.title,
    category: offer.category,
    learnerId: learner.id,
    learnerName: learner.name,
    mentorId: offer.mentorId,
    mentorName: offer.mentorName,
    startTime: slot.startTime,
    endTime: slot.endTime,
    duration: offer.duration,
    creditCost: offer.creditCost,
    status: 'Booked',
    createdAt: now.toISOString(),
  };

  const txId = generateUniqueId(
    'TX',
    new Set(state.transactions.map((t) => t.id))
  );

  const txResult = appendTransactionSafely(state.transactions, {
    id: txId,
    idempotencyKey: `booking:${bookingId}`,
    memberId: learner.id,
    type: 'Booking',
    amount: -offer.creditCost,
    date: now.toISOString(),
    bookingId,
    sessionTitle: offer.title,
    description: `Booked session with ${offer.mentorName}`,
  });

  if (!txResult.ok) {
    return {
      ok: false,
      code: 'DUPLICATE_TRANSACTION',
      error: 'Duplicate ledger transaction detected and blocked.',
      state,
    };
  }

  const updatedOffers = state.offers.map((o) => {
    if (o.id !== offer.id) return o;
    return {
      ...o,
      slots: o.slots.map((s) =>
        s.id === slot.id
          ? { ...s, isBooked: true, bookedByBookingId: bookingId }
          : s
      ),
    };
  });

  const nextState: SkillSwapState = {
    ...state,
    offers: updatedOffers,
    bookings: [newBooking, ...state.bookings],
    transactions: txResult.transactions,
    lastUpdatedAt: now.toISOString(),
  };

  return { ok: true, state: nextState, data: newBooking };
}

/**
 * Preview refund amount for cancellation without mutating state.
 */
export function getCancellationPreview(
  booking: Booking,
  now: Date = new Date()
): CancellationPreview {
  const hoursUntilStart =
    (new Date(booking.startTime).getTime() - now.getTime()) / (1000 * 60 * 60);

  if (hoursUntilStart >= 2) {
    return {
      bookingId: booking.id,
      hoursUntilStart,
      refundPercentage: 100,
      refundCredits: booking.creditCost,
      policySummary: 'Cancelled at least 2 hours before start: 100% full credit refund.',
    };
  }

  const refundCredits = Math.floor(booking.creditCost * 0.5);
  return {
    bookingId: booking.id,
    hoursUntilStart,
    refundPercentage: 50,
    refundCredits,
    policySummary:
      'Cancelled less than 2 hours before start: 50% refund (fractional credits rounded down).',
  };
}

/**
 * MODULE D: CANCEL BOOKING
 * - Only Booked sessions can be cancelled.
 * - Releases the time slot.
 * - Records refund in ledger with idempotency protection.
 */
export function cancelBooking(
  state: SkillSwapState,
  learnerId: string,
  bookingId: string,
  now: Date = new Date()
): EngineResult<{ booking: Booking; refundCredits: number; refundPercentage: 100 | 50 }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, code: 'BOOKING_NOT_FOUND', error: 'Booking record not found.', state };
  }

  if (booking.learnerId !== learnerId) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      error: 'Only the learner who booked this session can cancel it.',
      state,
    };
  }

  if (booking.status === 'Completed') {
    return {
      ok: false,
      code: 'CANNOT_CANCEL_COMPLETED',
      error: 'Completed sessions cannot be cancelled.',
      state,
    };
  }

  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      code: 'ALREADY_CANCELLED',
      error: 'This session has already been cancelled.',
      state,
    };
  }

  const preview = getCancellationPreview(booking, now);

  const txId = generateUniqueId(
    'TX',
    new Set(state.transactions.map((t) => t.id))
  );

  const txResult = appendTransactionSafely(state.transactions, {
    id: txId,
    idempotencyKey: `refund:${booking.id}`,
    memberId: booking.learnerId,
    type: 'Refund',
    amount: preview.refundCredits,
    date: now.toISOString(),
    bookingId: booking.id,
    sessionTitle: booking.skillTitle,
    description: `${preview.refundPercentage}% cancellation refund (${preview.refundCredits}/${booking.creditCost} credits)`,
  });

  if (!txResult.ok) {
    return {
      ok: false,
      code: 'DUPLICATE_REFUND',
      error: 'A refund for this booking has already been recorded.',
      state,
    };
  }

  const updatedBooking: Booking = {
    ...booking,
    status: 'Cancelled',
    cancelledAt: now.toISOString(),
    refundCredits: preview.refundCredits,
    refundPercentage: preview.refundPercentage,
  };

  const updatedBookings = state.bookings.map((b) =>
    b.id === booking.id ? updatedBooking : b
  );

  // Release time slot so another learner can book it
  const updatedOffers = state.offers.map((o) => {
    if (o.id !== booking.offerId) return o;
    return {
      ...o,
      slots: o.slots.map((s) =>
        s.id === booking.slotId
          ? { ...s, isBooked: false, bookedByBookingId: undefined }
          : s
      ),
    };
  });

  const nextState: SkillSwapState = {
    ...state,
    offers: updatedOffers,
    bookings: updatedBookings,
    transactions: txResult.transactions,
    lastUpdatedAt: now.toISOString(),
  };

  return {
    ok: true,
    state: nextState,
    data: {
      booking: updatedBooking,
      refundCredits: preview.refundCredits,
      refundPercentage: preview.refundPercentage,
    },
  };
}

/**
 * MODULE D: RATE COMPLETED SESSION
 * - Completed sessions only.
 * - Learner can rate only once.
 * - Rating must be integer 1..5.
 * - Immediately updates offer average rating.
 */
export function rateCompletedSession(
  state: SkillSwapState,
  learnerId: string,
  bookingId: string,
  rating: number,
  comment = '',
  now: Date = new Date()
): EngineResult<{ booking: Booking; updatedAverageRating: number }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, code: 'BOOKING_NOT_FOUND', error: 'Session not found.', state };
  }

  if (booking.learnerId !== learnerId) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      error: 'Only the learner who attended this session can submit a rating.',
      state,
    };
  }

  if (booking.status !== 'Completed') {
    return {
      ok: false,
      code: 'NOT_COMPLETED',
      error: 'You can only rate a session after your mentor marks it as Completed.',
      state,
    };
  }

  if (booking.rating !== undefined) {
    return {
      ok: false,
      code: 'ALREADY_RATED',
      error: 'You have already rated this session. Each completed session can be rated once.',
      state,
    };
  }

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    return {
      ok: false,
      code: 'INVALID_RATING',
      error: 'Rating must be a whole number between 1 and 5 stars.',
      state,
    };
  }

  const cleanComment = sanitizeText(comment, 280);
  const updatedBooking: Booking = {
    ...booking,
    rating,
    reviewComment: cleanComment || undefined,
    ratedAt: now.toISOString(),
  };

  let updatedAverageRating = rating;
  const updatedOffers = state.offers.map((offer) => {
    if (offer.id !== booking.offerId) return offer;
    const nextRatings = [
      ...offer.ratings,
      {
        bookingId: booking.id,
        learnerId: booking.learnerId,
        learnerName: booking.learnerName,
        score: rating,
        comment: cleanComment || undefined,
        createdAt: now.toISOString(),
      },
    ];
    const sum = nextRatings.reduce((acc, r) => acc + r.score, 0);
    updatedAverageRating = Math.round((sum / nextRatings.length) * 10) / 10;
    return {
      ...offer,
      ratings: nextRatings,
      averageRating: updatedAverageRating,
    };
  });

  const nextState: SkillSwapState = {
    ...state,
    offers: updatedOffers,
    bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
    lastUpdatedAt: now.toISOString(),
  };

  return {
    ok: true,
    state: nextState,
    data: { booking: updatedBooking, updatedAverageRating },
  };
}

/**
 * MODULE E: MENTOR DESK — CREATE SKILL OFFER
 */
export function createSkillOffer(
  state: SkillSwapState,
  mentorId: string,
  input: CreateOfferInput,
  now: Date = new Date()
): EngineResult<SkillOffer> {
  const mentor = getMemberById(state, mentorId);
  if (!mentor) {
    return { ok: false, code: 'INVALID_MEMBER', error: 'Mentor profile not found.', state };
  }

  const cleanTitle = sanitizeText(input.title, 90);
  const cleanDescription = sanitizeText(input.description, 320);

  if (cleanTitle.length < 3) {
    return {
      ok: false,
      code: 'INVALID_TITLE',
      error: 'Please enter a descriptive skill title (at least 3 characters).',
      state,
    };
  }

  if (cleanDescription.length < 10) {
    return {
      ok: false,
      code: 'INVALID_DESCRIPTION',
      error: 'Please include a short session overview (at least 10 characters).',
      state,
    };
  }

  if (!SKILL_CATEGORIES.includes(input.category)) {
    return { ok: false, code: 'INVALID_CATEGORY', error: 'Select a valid skill category.', state };
  }

  if (!SKILL_LEVELS.includes(input.level)) {
    return { ok: false, code: 'INVALID_LEVEL', error: 'Select a valid difficulty level.', state };
  }

  if (input.duration !== 30 && input.duration !== 60) {
    return {
      ok: false,
      code: 'INVALID_DURATION',
      error: 'Session duration must be 30 or 60 minutes.',
      state,
    };
  }

  if (!Number.isInteger(input.creditCost) || input.creditCost < 1 || input.creditCost > 5) {
    return {
      ok: false,
      code: 'INVALID_CREDIT_COST',
      error: 'Credit cost must be a whole number between 1 and 5 credits.',
      state,
    };
  }

  if (!input.slotStartTimes || input.slotStartTimes.length === 0) {
    return {
      ok: false,
      code: 'NO_SLOTS',
      error: 'Add at least one available upcoming time slot before publishing.',
      state,
    };
  }

  const parsedSlots: TimeSlot[] = [];
  const existingSlotIds = new Set(state.offers.flatMap((o) => o.slots.map((s) => s.id)));
  const nowMs = now.getTime();

  for (const iso of input.slotStartTimes) {
    const start = new Date(iso);
    if (Number.isNaN(start.getTime())) {
      return { ok: false, code: 'INVALID_SLOT_DATE', error: 'One of the time slots has an invalid date.', state };
    }
    if (start.getTime() <= nowMs) {
      return {
        ok: false,
        code: 'PAST_SLOT',
        error: 'All time slots must be scheduled in the future.',
        state,
      };
    }
    const end = new Date(start.getTime() + input.duration * 60 * 1000);
    const overlapsSelf = parsedSlots.some((existing) =>
      intervalsOverlap(start, end, existing.startTime, existing.endTime)
    );
    if (overlapsSelf) {
      return {
        ok: false,
        code: 'OVERLAPPING_OFFER_SLOTS',
        error: 'Time slots within the same offer cannot overlap each other.',
        state,
      };
    }

    const slotId = generateUniqueId('slot', existingSlotIds);
    existingSlotIds.add(slotId);
    parsedSlots.push({
      id: slotId,
      startTime: start.toISOString(),
      endTime: end.toISOString(),
      isBooked: false,
    });
  }

  parsedSlots.sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const offerId = generateUniqueId('offer', new Set(state.offers.map((o) => o.id)));
  const newOffer: SkillOffer = {
    id: offerId,
    title: cleanTitle,
    description: cleanDescription,
    mentorId: mentor.id,
    mentorName: mentor.name,
    category: input.category,
    level: input.level,
    duration: input.duration,
    creditCost: input.creditCost,
    ratings: [],
    averageRating: 0,
    slots: parsedSlots,
    createdAt: now.toISOString(),
  };

  const nextState: SkillSwapState = {
    ...state,
    offers: [newOffer, ...state.offers],
    lastUpdatedAt: now.toISOString(),
  };

  return { ok: true, state: nextState, data: newOffer };
}

/**
 * MODULE E: MENTOR DESK — MARK SESSION COMPLETED
 * - Reject before session start time.
 * - Reject Cancelled or already Completed sessions.
 * - Awards credits to mentor ONLY after completion and records Earning in ledger.
 */
export function completeSession(
  state: SkillSwapState,
  mentorId: string,
  bookingId: string,
  now: Date = new Date()
): EngineResult<{ booking: Booking; creditsEarned: number }> {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return { ok: false, code: 'BOOKING_NOT_FOUND', error: 'Booking not found.', state };
  }

  if (booking.mentorId !== mentorId) {
    return {
      ok: false,
      code: 'UNAUTHORIZED',
      error: 'Only the assigned mentor can mark this session as completed.',
      state,
    };
  }

  if (booking.status === 'Cancelled') {
    return {
      ok: false,
      code: 'CANNOT_COMPLETE_CANCELLED',
      error: 'Cancelled sessions cannot be marked as completed.',
      state,
    };
  }

  if (booking.status === 'Completed') {
    return {
      ok: false,
      code: 'ALREADY_COMPLETED',
      error: 'This session has already been marked as completed.',
      state,
    };
  }

  if (now.getTime() < new Date(booking.startTime).getTime()) {
    return {
      ok: false,
      code: 'TOO_EARLY',
      error: 'You can only mark a session as completed after its scheduled start time.',
      state,
    };
  }

  const txId = generateUniqueId(
    'TX',
    new Set(state.transactions.map((t) => t.id))
  );

  const txResult = appendTransactionSafely(state.transactions, {
    id: txId,
    idempotencyKey: `earning:${booking.id}`,
    memberId: mentorId,
    type: 'Earning',
    amount: booking.creditCost,
    date: now.toISOString(),
    bookingId: booking.id,
    sessionTitle: booking.skillTitle,
    description: `Completed teaching session for ${booking.learnerName}`,
  });

  if (!txResult.ok) {
    return {
      ok: false,
      code: 'DUPLICATE_EARNING',
      error: 'Credits for this session were already awarded.',
      state,
    };
  }

  const updatedBooking: Booking = {
    ...booking,
    status: 'Completed',
    completedAt: now.toISOString(),
  };

  const nextState: SkillSwapState = {
    ...state,
    bookings: state.bookings.map((b) => (b.id === booking.id ? updatedBooking : b)),
    transactions: txResult.transactions,
    lastUpdatedAt: now.toISOString(),
  };

  return {
    ok: true,
    state: nextState,
    data: { booking: updatedBooking, creditsEarned: booking.creditCost },
  };
}

/**
 * GAMIFICATION ENGINE — Purely derived from genuine learning & teaching activity.
 */
export function computeLevelInfo(totalXp: number): LevelInfo {
  let currentIndex = 0;
  for (let i = 0; i < LEVELS.length; i += 1) {
    if (totalXp >= LEVELS[i].minXp) {
      currentIndex = i;
    }
  }

  const current = LEVELS[currentIndex];
  const next = LEVELS[currentIndex + 1] ?? null;

  if (!next) {
    return {
      name: current.name,
      index: currentIndex + 1,
      minXp: current.minXp,
      nextLevelName: null,
      nextLevelXp: null,
      progressPercent: 100,
      xpIntoLevel: totalXp - current.minXp,
      xpNeededForNext: 0,
    };
  }

  const span = next.minXp - current.minXp;
  const xpIntoLevel = totalXp - current.minXp;
  const progressPercent = Math.min(100, Math.max(0, Math.round((xpIntoLevel / span) * 100)));

  return {
    name: current.name,
    index: currentIndex + 1,
    minXp: current.minXp,
    nextLevelName: next.name,
    nextLevelXp: next.minXp,
    progressPercent,
    xpIntoLevel,
    xpNeededForNext: Math.max(0, next.minXp - totalXp),
  };
}

function toLocalDateKey(isoOrDate: string | Date): string {
  const d = new Date(isoOrDate);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function computeStreakDays(activityDates: string[], now: Date = new Date()): number {
  if (activityDates.length === 0) return 0;
  const uniqueDays = new Set(activityDates.map((d) => toLocalDateKey(d)));
  const todayKey = toLocalDateKey(now);
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const yesterdayKey = toLocalDateKey(yesterday);

  let cursor: Date | null = null;
  if (uniqueDays.has(todayKey)) {
    cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (uniqueDays.has(yesterdayKey)) {
    cursor = new Date(yesterday.getFullYear(), yesterday.getMonth(), yesterday.getDate());
  } else {
    return 0;
  }

  let streak = 0;
  while (cursor && uniqueDays.has(toLocalDateKey(cursor))) {
    streak += 1;
    cursor = new Date(cursor.getTime() - 24 * 60 * 60 * 1000);
  }
  return streak;
}

export function computeMemberGamification(
  state: SkillSwapState,
  memberId: string,
  now: Date = new Date()
): MemberGamification {
  const completedLearning = state.bookings.filter(
    (b) => b.learnerId === memberId && b.status === 'Completed'
  );
  const completedTeaching = state.bookings.filter(
    (b) => b.mentorId === memberId && b.status === 'Completed'
  );
  const activeBookings = getActiveLearnerBookings(state, memberId);
  const publishedOffers = state.offers.filter((o) => o.mentorId === memberId);

  const positiveRatingsReceived = completedTeaching.filter(
    (b) => b.rating !== undefined && b.rating >= 4
  ).length;
  const reviewsSubmitted = completedLearning.filter((b) => b.rating !== undefined).length;

  const learningXp = completedLearning.length * XP_REWARDS.LEARNING_COMPLETED;
  const teachingXp = completedTeaching.length * XP_REWARDS.TEACHING_COMPLETED;
  const positiveFeedbackXp = positiveRatingsReceived * XP_REWARDS.POSITIVE_MENTOR_RATING;
  const reviewXp = reviewsSubmitted * XP_REWARDS.SUBMIT_REVIEW;

  const totalXp = learningXp + teachingXp + positiveFeedbackXp + reviewXp;
  const level = computeLevelInfo(totalXp);

  // Activity dates from real completed sessions or bookings made by the member
  const activityDates: string[] = [];
  for (const b of state.bookings) {
    if (b.learnerId === memberId || b.mentorId === memberId) {
      if (b.status === 'Completed' && b.completedAt) {
        activityDates.push(b.completedAt);
      } else if (b.status === 'Booked' && b.learnerId === memberId) {
        activityDates.push(b.createdAt);
      }
    }
  }
  const streakDays = computeStreakDays(activityDates, now);

  const uniqueSkillsLearned = Array.from(new Set(completedLearning.map((b) => b.skillTitle)));
  const uniqueLearnedCategories = new Set(completedLearning.map((b) => b.category)).size;
  const totalCompletedSessions = completedLearning.length + completedTeaching.length;

  const teachingMinutes = completedTeaching.reduce((sum, b) => sum + b.duration, 0);
  const learningMinutes = completedLearning.reduce((sum, b) => sum + b.duration, 0);
  const wallet = getMemberWalletSummary(state, memberId);

  const ratedTeaching = completedTeaching.filter((b) => b.rating !== undefined);
  const averageMentorRating =
    ratedTeaching.length > 0
      ? Math.round(
          (ratedTeaching.reduce((s, b) => s + (b.rating ?? 0), 0) / ratedTeaching.length) * 10
        ) / 10
      : null;

  const achievements: AchievementStatus[] = [
    {
      id: 'first-lesson',
      title: 'First Lesson',
      description: 'Complete your first peer learning session.',
      criteriaLabel: '1 learning session completed',
      unlocked: completedLearning.length >= 1,
      progressCurrent: Math.min(completedLearning.length, 1),
      progressTarget: 1,
      category: 'learning',
    },
    {
      id: 'first-teaching',
      title: 'First Teaching Session',
      description: 'Teach a fellow student and mark the session complete.',
      criteriaLabel: '1 teaching session completed',
      unlocked: completedTeaching.length >= 1,
      progressCurrent: Math.min(completedTeaching.length, 1),
      progressTarget: 1,
      category: 'teaching',
    },
    {
      id: 'knowledge-sharer',
      title: 'Knowledge Sharer',
      description: 'Publish at least 2 skill offers in the Marketplace.',
      criteriaLabel: '2 skill offers published',
      unlocked: publishedOffers.length >= 2,
      progressCurrent: Math.min(publishedOffers.length, 2),
      progressTarget: 2,
      category: 'teaching',
    },
    {
      id: 'fast-learner',
      title: 'Fast Learner',
      description: 'Complete learning sessions across 2 different skill categories.',
      criteriaLabel: '2 categories learned',
      unlocked: uniqueLearnedCategories >= 2,
      progressCurrent: Math.min(uniqueLearnedCategories, 2),
      progressTarget: 2,
      category: 'learning',
    },
    {
      id: 'five-sessions',
      title: '5 Sessions Completed',
      description: 'Reach 5 total completed teaching or learning sessions.',
      criteriaLabel: '5 total sessions completed',
      unlocked: totalCompletedSessions >= 5,
      progressCurrent: Math.min(totalCompletedSessions, 5),
      progressTarget: 5,
      category: 'milestone',
    },
    {
      id: 'ten-sessions',
      title: '10 Sessions Completed',
      description: 'Reach 10 total completed teaching or learning sessions.',
      criteriaLabel: '10 total sessions completed',
      unlocked: totalCompletedSessions >= 10,
      progressCurrent: Math.min(totalCompletedSessions, 10),
      progressTarget: 10,
      category: 'milestone',
    },
    {
      id: 'helpful-mentor',
      title: 'Helpful Mentor',
      description: 'Earn an average rating of 4.5+ across your rated teaching sessions.',
      criteriaLabel: '4.5+ rating with 2+ rated sessions',
      unlocked: ratedTeaching.length >= 2 && (averageMentorRating ?? 0) >= 4.5,
      progressCurrent: Math.min(ratedTeaching.length, 2),
      progressTarget: 2,
      category: 'community',
    },
    {
      id: 'learning-champion',
      title: 'Learning Champion',
      description: 'Reach Skilled Learner level (350 XP) or maintain a 3-day learning streak.',
      criteriaLabel: '350 XP or 3-day streak',
      unlocked: totalXp >= 350 || streakDays >= 3,
      progressCurrent: Math.min(totalXp, 350),
      progressTarget: 350,
      category: 'community',
    },
  ];

  return {
    memberId,
    totalXp,
    xpBreakdown: {
      learningXp,
      teachingXp,
      positiveFeedbackXp,
      reviewXp,
    },
    level,
    achievements,
    unlockedCount: achievements.filter((a) => a.unlocked).length,
    streakDays,
    activeDatesCount: new Set(activityDates.map((d) => toLocalDateKey(d))).size,
    stats: {
      skillsLearnedCount: uniqueSkillsLearned.length,
      skillsLearnedTitles: uniqueSkillsLearned,
      completedLearningCount: completedLearning.length,
      completedTeachingCount: completedTeaching.length,
      totalCompletedSessions,
      activeBookingsCount: activeBookings.length,
      teachingHours: Math.round((teachingMinutes / 60) * 10) / 10,
      learningHours: Math.round((learningMinutes / 60) * 10) / 10,
      creditsEarned: wallet.totalEarned,
      averageMentorRating,
      ratedTeachingCount: ratedTeaching.length,
      publishedOffersCount: publishedOffers.length,
    },
  };
}

export interface LeaderboardEntry {
  member: Member;
  totalXp: number;
  levelName: LevelName;
  completedSessions: number;
  teachingSessions: number;
  learningSessions: number;
  averageMentorRating: number | null;
  creditsEarned: number;
}

export function getLeaderboard(
  state: SkillSwapState,
  mode: 'mentors' | 'learners',
  now: Date = new Date()
): LeaderboardEntry[] {
  const entries: LeaderboardEntry[] = state.members.map((member) => {
    const g = computeMemberGamification(state, member.id, now);
    return {
      member,
      totalXp: g.totalXp,
      levelName: g.level.name,
      completedSessions: g.stats.totalCompletedSessions,
      teachingSessions: g.stats.completedTeachingCount,
      learningSessions: g.stats.completedLearningCount,
      averageMentorRating: g.stats.averageMentorRating,
      creditsEarned: g.stats.creditsEarned,
    };
  });

  return entries.sort((a, b) => {
    if (mode === 'mentors') {
      if (b.teachingSessions !== a.teachingSessions) {
        return b.teachingSessions - a.teachingSessions;
      }
      if (b.totalXp !== a.totalXp) return b.totalXp - a.totalXp;
      return b.creditsEarned - a.creditsEarned;
    }
    if (b.learningSessions !== a.learningSessions) {
      return b.learningSessions - a.learningSessions;
    }
    if (b.totalXp !== a.totalXp) return b.totalXp - a.totalXp;
    return b.completedSessions - a.completedSessions;
  });
}

export function switchActiveMember(state: SkillSwapState, memberId: string): SkillSwapState {
  const exists = state.members.some((m) => m.id === memberId && m.isSelectableDemoMember);
  if (!exists) return state;
  return {
    ...state,
    activeMemberId: memberId,
  };
}

export interface RecommendedOffer {
  offer: SkillOffer;
  reason: string;
  matchedCategory: SkillCategory;
}

/**
 * OPTIONAL ENHANCEMENT: Suggest open peer skill offers based on categories
 * the member has booked before (excludes own offers, fully booked offers,
 * and offers the member already holds an active booking for).
 */
export function getRecommendedOffers(
  state: SkillSwapState,
  memberId: string,
  now: Date = new Date(),
  limit = 3
): RecommendedOffer[] {
  const memberBookings = state.bookings.filter((b) => b.learnerId === memberId);
  if (memberBookings.length === 0) return [];

  const categoryWeights = new Map<SkillCategory, number>();
  const activeOfferIds = new Set<string>();
  for (const b of memberBookings) {
    categoryWeights.set(b.category, (categoryWeights.get(b.category) ?? 0) + 1);
    if (b.status === 'Booked') {
      activeOfferIds.add(b.offerId);
    }
  }

  const candidates = state.offers
    .filter((offer) => {
      if (offer.mentorId === memberId) return false;
      if (activeOfferIds.has(offer.id)) return false;
      if (!categoryWeights.has(offer.category)) return false;
      return getAvailableSlots(offer, now).length > 0;
    })
    .sort((a, b) => {
      const wDiff = (categoryWeights.get(b.category) ?? 0) - (categoryWeights.get(a.category) ?? 0);
      if (wDiff !== 0) return wDiff;
      if (b.averageRating !== a.averageRating) return b.averageRating - a.averageRating;
      return a.creditCost - b.creditCost;
    });

  return candidates.slice(0, limit).map((offer) => ({
    offer,
    matchedCategory: offer.category,
    reason: `Because you booked ${offer.category}`,
  }));
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  // Prevent CSV formula injection in spreadsheet apps
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

/**
 * OPTIONAL ENHANCEMENT: Export a member's complete reconciled credit ledger as CSV.
 */
export function generateWalletCsv(wallet: WalletSummary, memberName: string): string {
  const headers = [
    'Date (ISO)',
    'Transaction ID',
    'Member',
    'Type',
    'Booking ID',
    'Related Session',
    'Description',
    'Credits',
  ];

  const rows: (string | number)[][] = [
    [
      '',
      'STARTING-BALANCE',
      memberName,
      'Starting Credits',
      '',
      'New Member Credit Grant',
      'Initial starting allocation',
      wallet.startingCredits,
    ],
    ...wallet.transactions
      .slice()
      .reverse()
      .map((tx) => [
        tx.date,
        tx.id,
        memberName,
        tx.type,
        tx.bookingId,
        tx.sessionTitle,
        tx.description,
        tx.amount,
      ]),
    [
      new Date().toISOString(),
      'CURRENT-BALANCE',
      memberName,
      'Reconciled Balance',
      '',
      'Verified Ledger Total',
      `10 starting + ${wallet.totalEarned} earned + ${wallet.totalRefunded} refunded - ${wallet.totalSpent} spent`,
      wallet.balance,
    ],
  ];

  return [headers, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\r\n');
}

