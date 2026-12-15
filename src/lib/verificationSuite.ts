import { createInitialSeedState, STARTING_CREDITS } from '../data/seedData';
import {
  bookSession,
  cancelBooking,
  completeSession,
  createSkillOffer,
  generateWalletCsv,
  getMemberBalance,
  getMemberWalletSummary,
  getRecommendedOffers,
  rateCompletedSession,
} from './skillswapEngine';
import { SkillSwapState } from '../types/skillswap';

export interface VerificationCaseResult {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
}

function makeFreshSandboxState(baseDate: Date): SkillSwapState {
  const seed = createInitialSeedState(baseDate);
  const cleanOffers = seed.offers.map((offer) => ({
    ...offer,
    slots: offer.slots
      .filter((s) => new Date(s.startTime).getTime() > baseDate.getTime())
      .map((s) => ({ ...s, isBooked: false, bookedByBookingId: undefined })),
  }));

  return {
    ...seed,
    offers: cleanOffers,
    bookings: [],
    transactions: [],
  };
}

/**
 * Covers all 14 official SkillSwap Problem Statement self-test scenarios
 * plus CSV ledger export & recommendation validation.
 */
export function runBusinessRuleVerificationSuite(): VerificationCaseResult[] {
  const now = new Date('2026-12-15T10:00:00.000Z');
  const results: VerificationCaseResult[] = [];

  // 1. Book a 3-credit session with 10 credits -> Balance becomes 7; ledger shows booking entry
  {
    const state = makeFreshSandboxState(now);
    const javaOffer = state.offers.find((o) => o.id === 'offer-java-oop')!;
    const res = bookSession(state, 'member-gaurav', javaOffer.id, javaOffer.slots[0].id, now);
    const wallet = getMemberWalletSummary(res.state, 'member-gaurav');
    const hasBookingTx = wallet.transactions.some(
      (tx) => tx.type === 'Booking' && tx.amount === -3 && tx.bookingId === res.data?.id
    );
    const passed = res.ok && wallet.balance === 7 && hasBookingTx && wallet.isLedgerAccurate;
    results.push({
      id: 'T1',
      name: 'Book a 3-credit session with 10 credits (balance becomes 7)',
      passed,
      detail: passed
        ? `Balance updated 10 -> 7; ledger recorded Booking entry for ${res.data?.id}.`
        : `Expected balance 7 with Booking ledger entry, got ${wallet.balance}.`,
    });
  }

  // 2. Book a 5-credit session with 4 credits -> Blocked: not enough credits
  {
    let state = makeFreshSandboxState(now);
    const javaOffer = state.offers.find((o) => o.id === 'offer-java-oop')!;
    const sqlOffer = state.offers.find((o) => o.id === 'offer-sql-analytics')!;
    const sysOffer = state.offers.find((o) => o.id === 'offer-system-design')!;

    state = bookSession(state, 'member-gaurav', javaOffer.id, javaOffer.slots[0].id, now).state;
    state = bookSession(state, 'member-gaurav', sqlOffer.id, sqlOffer.slots[1].id, now).state;
    const balBefore = getMemberBalance(state, 'member-gaurav');
    const r3 = bookSession(state, 'member-gaurav', sysOffer.id, sysOffer.slots[0].id, now);
    const passed =
      balBefore === 4 &&
      !r3.ok &&
      r3.code === 'INSUFFICIENT_CREDITS' &&
      getMemberBalance(r3.state, 'member-gaurav') === 4;
    results.push({
      id: 'T2',
      name: 'Book a 5-credit session with 4 credits (blocked)',
      passed,
      detail: passed
        ? `Blocked with ${r3.code}; balance preserved at 4 credits.`
        : `Expected INSUFFICIENT_CREDITS at 4 credits, got ok=${r3.ok}, bal=${balBefore}.`,
    });
  }

  // 3. Book your own offer -> Blocked with clear message
  {
    const state = makeFreshSandboxState(now);
    const ownOffer = state.offers.find((o) => o.mentorId === 'member-gaurav')!;
    const res = bookSession(state, 'member-gaurav', ownOffer.id, ownOffer.slots[0].id, now);
    const passed = !res.ok && res.code === 'OWN_OFFER';
    results.push({
      id: 'T3',
      name: 'Book your own offer (blocked)',
      passed,
      detail: passed ? `Blocked with ${res.code}.` : `Expected OWN_OFFER, got ${res.code}.`,
    });
  }

  // 4. Book a slot already taken by someone else -> Blocked: slot unavailable
  {
    const state = makeFreshSandboxState(now);
    const offer = state.offers.find((o) => o.id === 'offer-java-oop')!;
    const slotId = offer.slots[0].id;
    const first = bookSession(state, 'member-gaurav', offer.id, slotId, now);
    const second = bookSession(first.state, 'member-priya', offer.id, slotId, now);
    const passed = first.ok && !second.ok && second.code === 'SLOT_UNAVAILABLE';
    results.push({
      id: 'T4',
      name: 'Book a slot already taken by someone else (blocked)',
      passed,
      detail: passed
        ? `First learner booked; second learner blocked with ${second.code}.`
        : `Expected SLOT_UNAVAILABLE, got ${second.code}.`,
    });
  }

  // 5. Hold 3 active bookings and try a fourth -> Blocked: booking limit reached
  {
    let state = makeFreshSandboxState(now);
    const twOffer = state.offers.find((o) => o.id === 'offer-tailwind-responsive')!;
    const pitchOffer = state.offers.find((o) => o.id === 'offer-hackathon-pitch')!;
    const figmaOffer = state.offers.find((o) => o.id === 'offer-figma-systems')!;
    const gitOffer = state.offers.find((o) => o.id === 'offer-git-docker')!;

    const b1 = bookSession(state, 'member-gaurav', twOffer.id, twOffer.slots[0].id, now);
    state = b1.state;
    const b2 = bookSession(state, 'member-gaurav', pitchOffer.id, pitchOffer.slots[0].id, now);
    state = b2.state;
    const b3 = bookSession(state, 'member-gaurav', figmaOffer.id, figmaOffer.slots[1].id, now);
    state = b3.state;
    const b4 = bookSession(state, 'member-gaurav', gitOffer.id, gitOffer.slots[1].id, now);

    const passed = b1.ok && b2.ok && b3.ok && !b4.ok && b4.code === 'MAX_ACTIVE_BOOKINGS';
    results.push({
      id: 'T5',
      name: 'Hold 3 active bookings and try a fourth (blocked)',
      passed,
      detail: passed
        ? `3 bookings active; 4th blocked with ${b4.code}.`
        : `Expected MAX_ACTIVE_BOOKINGS, got ${b4.code}.`,
    });
  }

  // 6. Book two sessions at overlapping times -> Second booking blocked
  {
    const state = makeFreshSandboxState(now);
    const twOffer = state.offers.find((o) => o.id === 'offer-tailwind-responsive')!;
    const figmaOffer = state.offers.find((o) => o.id === 'offer-figma-systems')!;
    const b1 = bookSession(state, 'member-gaurav', twOffer.id, twOffer.slots[0].id, now);
    const b2 = bookSession(b1.state, 'member-gaurav', figmaOffer.id, figmaOffer.slots[0].id, now);
    const passed = b1.ok && !b2.ok && b2.code === 'OVERLAPPING_SESSION';
    results.push({
      id: 'T6',
      name: 'Book two sessions at overlapping times (blocked)',
      passed,
      detail: passed ? `Overlap blocked with ${b2.code}.` : `Expected OVERLAPPING_SESSION.`,
    });
  }

  // 7. Cancel 5 hours before start (cost 3) -> Full refund of 3 credits; slot reopens
  {
    const state = makeFreshSandboxState(now);
    const javaOffer = state.offers.find((o) => o.id === 'offer-java-oop')!;
    const slot = javaOffer.slots[1]; // >= 6h ahead
    const booked = bookSession(state, 'member-gaurav', javaOffer.id, slot.id, now);
    const fiveHoursBefore = new Date(new Date(slot.startTime).getTime() - 5 * 60 * 60 * 1000);
    const cancelled = cancelBooking(booked.state, 'member-gaurav', booked.data!.id, fiveHoursBefore);
    const balAfter = getMemberBalance(cancelled.state, 'member-gaurav');
    const releasedSlot = cancelled.state.offers
      .find((o) => o.id === javaOffer.id)!
      .slots.find((s) => s.id === slot.id)!;
    const passed =
      cancelled.ok &&
      cancelled.data?.refundCredits === 3 &&
      cancelled.data?.refundPercentage === 100 &&
      balAfter === 10 &&
      !releasedSlot.isBooked;
    results.push({
      id: 'T7',
      name: 'Cancel 5 hours before start (full 3-credit refund & slot reopens)',
      passed,
      detail: passed
        ? `Refunded +3 credits (100%); balance restored to 10; slot reopened.`
        : `Expected full 3-credit refund and balance 10, got ${balAfter}.`,
    });
  }

  // 8. Cancel 1 hour before start (cost 3) -> Refund of 1 credit (50% rounded down)
  {
    const state = makeFreshSandboxState(now);
    const javaOffer = state.offers.find((o) => o.id === 'offer-java-oop')!;
    const slot = javaOffer.slots[0];
    const booked = bookSession(state, 'member-gaurav', javaOffer.id, slot.id, now);
    const oneHourBefore = new Date(new Date(slot.startTime).getTime() - 60 * 60 * 1000);
    const cancelled = cancelBooking(booked.state, 'member-gaurav', booked.data!.id, oneHourBefore);
    const balAfter = getMemberBalance(cancelled.state, 'member-gaurav');
    const releasedSlot = cancelled.state.offers
      .find((o) => o.id === javaOffer.id)!
      .slots.find((s) => s.id === slot.id)!;
    const passed =
      cancelled.ok &&
      cancelled.data?.refundCredits === 1 &&
      balAfter === 8 &&
      !releasedSlot.isBooked;
    results.push({
      id: 'T8',
      name: 'Cancel 1 hour before start (1-credit 50% rounded-down refund)',
      passed,
      detail: passed
        ? `Refunded +1 credit (floor(3 × 0.5)); balance is 8; slot released.`
        : `Expected refund 1 & balance 8, got refund=${cancelled.data?.refundCredits}, bal=${balAfter}.`,
    });
  }

  // 9. Try to cancel a Completed session -> Not allowed
  {
    const state = makeFreshSandboxState(now);
    const javaOffer = state.offers.find((o) => o.id === 'offer-java-oop')!;
    const slot = javaOffer.slots[0];
    const booked = bookSession(state, 'member-gaurav', javaOffer.id, slot.id, now);
    const afterStart = new Date(new Date(slot.startTime).getTime() + 10 * 60 * 1000);
    const completed = completeSession(booked.state, 'member-rahul', booked.data!.id, afterStart);
    const cancelAttempt = cancelBooking(
      completed.state,
      'member-gaurav',
      booked.data!.id,
      afterStart
    );
    const passed = completed.ok && !cancelAttempt.ok && cancelAttempt.code === 'CANNOT_CANCEL_COMPLETED';
    results.push({
      id: 'T9',
      name: 'Try to cancel a Completed session (blocked)',
      passed,
      detail: passed
        ? `Rejected with ${cancelAttempt.code} as expected.`
        : `Expected CANNOT_CANCEL_COMPLETED, got ${cancelAttempt.code}.`,
    });
  }

  // 10. Mentor marks a session Completed before it starts -> Not allowed
  {
    const state = makeFreshSandboxState(now);
    const javaOffer = state.offers.find((o) => o.id === 'offer-java-oop')!;
    const slot = javaOffer.slots[0];
    const booked = bookSession(state, 'member-gaurav', javaOffer.id, slot.id, now);
    const early = completeSession(booked.state, 'member-rahul', booked.data!.id, now);
    const passed = !early.ok && early.code === 'TOO_EARLY';
    results.push({
      id: 'T10',
      name: 'Mentor marks a session Completed before it starts (blocked)',
      passed,
      detail: passed ? `Blocked with ${early.code}.` : `Expected TOO_EARLY, got ${early.code}.`,
    });
  }

  // 11. Mentor marks a session Completed after it starts -> Mentor wallet increases; ledger entry added
  {
    const state = makeFreshSandboxState(now);
    const javaOffer = state.offers.find((o) => o.id === 'offer-java-oop')!;
    const slot = javaOffer.slots[0];
    const booked = bookSession(state, 'member-gaurav', javaOffer.id, slot.id, now);
    const afterStart = new Date(new Date(slot.startTime).getTime() + 15 * 60 * 1000);
    const completed = completeSession(booked.state, 'member-rahul', booked.data!.id, afterStart);
    const rahulWallet = getMemberWalletSummary(completed.state, 'member-rahul');
    const hasEarningTx = rahulWallet.transactions.some(
      (tx) => tx.type === 'Earning' && tx.amount === 3 && tx.bookingId === booked.data!.id
    );
    const passed =
      completed.ok &&
      rahulWallet.balance === STARTING_CREDITS + 3 &&
      hasEarningTx &&
      rahulWallet.isLedgerAccurate;
    results.push({
      id: 'T11',
      name: 'Mentor completes session after start (wallet & ledger increase)',
      passed,
      detail: passed
        ? `Rahul credited +3 to ${rahulWallet.balance} credits with Earning ledger entry.`
        : `Expected balance 13 with Earning entry, got ${rahulWallet.balance}.`,
    });
  }

  // 12. Rate a completed session twice -> Second rating is blocked; average updates on first
  {
    const state = makeFreshSandboxState(now);
    const javaOffer = state.offers.find((o) => o.id === 'offer-java-oop')!;
    const slot = javaOffer.slots[0];
    const booked = bookSession(state, 'member-gaurav', javaOffer.id, slot.id, now);
    const afterStart = new Date(new Date(slot.startTime).getTime() + 15 * 60 * 1000);
    const completed = completeSession(booked.state, 'member-rahul', booked.data!.id, afterStart);
    const r1 = rateCompletedSession(completed.state, 'member-gaurav', booked.data!.id, 5, 'Clear!', afterStart);
    const r2 = rateCompletedSession(r1.state, 'member-gaurav', booked.data!.id, 3, 'Duplicate', afterStart);
    const passed = r1.ok && !r2.ok && r2.code === 'ALREADY_RATED';
    results.push({
      id: 'T12',
      name: 'Rate a completed session twice (second rating blocked)',
      passed,
      detail: passed
        ? `1st rating accepted (avg ${r1.data?.updatedAverageRating}); 2nd blocked with ${r2.code}.`
        : `Expected ALREADY_RATED on second attempt, got ${r2.code}.`,
    });
  }

  // 13. Create an offer with no time slot -> Rejected with an error
  {
    const state = makeFreshSandboxState(now);
    const noSlot = createSkillOffer(
      state,
      'member-gaurav',
      {
        title: 'Graph Algorithms Intensive',
        description: 'Practice BFS, DFS, and shortest path problems with Python.',
        category: 'Programming',
        level: 'Intermediate',
        duration: 60,
        creditCost: 3,
        slotStartTimes: [],
      },
      now
    );
    const passed = !noSlot.ok && noSlot.code === 'NO_SLOTS';
    results.push({
      id: 'T13',
      name: 'Create an offer with no time slot (rejected)',
      passed,
      detail: passed ? `Rejected with ${noSlot.code}.` : `Expected NO_SLOTS, got ${noSlot.code}.`,
    });
  }

  // 14. Persistence round-trip, recommendations & CSV ledger export
  {
    const state = makeFreshSandboxState(now);
    const javaOffer = state.offers.find((o) => o.id === 'offer-java-oop')!;
    const booked = bookSession(state, 'member-gaurav', javaOffer.id, javaOffer.slots[0].id, now);
    const rehydrated = JSON.parse(JSON.stringify(booked.state)) as SkillSwapState;
    const bal = getMemberBalance(rehydrated, 'member-gaurav');
    const recs = getRecommendedOffers(rehydrated, 'member-gaurav', now);
    const csv = generateWalletCsv(getMemberWalletSummary(rehydrated, 'member-gaurav'), 'Gaurav');
    const passed =
      bal === 7 &&
      rehydrated.bookings.length === 1 &&
      recs.every((r) => r.offer.mentorId !== 'member-gaurav') &&
      csv.includes('STARTING-BALANCE') &&
      csv.includes('CURRENT-BALANCE');
    results.push({
      id: 'T14',
      name: 'State serialization persistence, category recommendations & CSV export',
      passed,
      detail: passed
        ? `JSON persistence preserved 7-credit balance & booking; CSV ledger & recommendations valid.`
        : `Persistence/CSV/recommendation check failed.`,
    });
  }

  return results;
}
