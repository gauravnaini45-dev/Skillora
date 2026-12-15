import { createInitialSeedState, STARTING_CREDITS } from '../data/seedData';
import {
  bookSession,
  cancelBooking,
  completeSession,
  createSkillOffer,
  getMemberBalance,
  getMemberWalletSummary,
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
  // Reset bookings & transactions so each test starts from clean 10-credit members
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

export function runBusinessRuleVerificationSuite(): VerificationCaseResult[] {
  const now = new Date('2026-12-15T10:00:00.000Z');
  const results: VerificationCaseResult[] = [];

  // Scenario 1: Book a 3-credit session with 10 credits -> balance becomes 7
  {
    const state = makeFreshSandboxState(now);
    const javaOffer = state.offers.find((o) => o.id === 'offer-java-oop')!; // 3 credits, Rahul
    const openSlot = javaOffer.slots[0];
    const startBal = getMemberBalance(state, 'member-gaurav');
    const res = bookSession(state, 'member-gaurav', javaOffer.id, openSlot.id, now);
    const endBal = getMemberBalance(res.state, 'member-gaurav');
    const passed = res.ok && startBal === 10 && endBal === 7;
    results.push({
      id: 'T1',
      name: 'Book a 3-credit session with 10 credits (balance becomes 7)',
      passed,
      detail: passed
        ? `Balance updated from ${startBal} to ${endBal} credits; booking ${res.data?.id} created.`
        : `Expected balance 7, got ${endBal} (${res.error ?? 'unknown error'}).`,
    });
  }

  // Scenario 2: Book a 5-credit session with 4 credits -> reject
  {
    let state = makeFreshSandboxState(now);
    // Spend 6 credits first (3 + 3) so balance becomes 4
    const javaOffer = state.offers.find((o) => o.id === 'offer-java-oop')!; // 3 credits
    const sqlOffer = state.offers.find((o) => o.id === 'offer-sql-analytics')!; // 3 credits
    const sysOffer = state.offers.find((o) => o.id === 'offer-system-design')!; // 5 credits

    const r1 = bookSession(state, 'member-gaurav', javaOffer.id, javaOffer.slots[0].id, now);
    state = r1.state;
    const r2 = bookSession(state, 'member-gaurav', sqlOffer.id, sqlOffer.slots[1].id, now);
    state = r2.state;

    const balBefore = getMemberBalance(state, 'member-gaurav'); // 4
    const r3 = bookSession(state, 'member-gaurav', sysOffer.id, sysOffer.slots[0].id, now);
    const balAfter = getMemberBalance(r3.state, 'member-gaurav');
    const passed = balBefore === 4 && !r3.ok && r3.code === 'INSUFFICIENT_CREDITS' && balAfter === 4;
    results.push({
      id: 'T2',
      name: 'Book a 5-credit session with 4 credits (reject)',
      passed,
      detail: passed
        ? `Rejected with code ${r3.code}; balance preserved at ${balAfter} credits.`
        : `Expected INSUFFICIENT_CREDITS at 4 credits, got ok=${r3.ok}, balBefore=${balBefore}.`,
    });
  }

  // Scenario 3: Book your own offer -> reject
  {
    const state = makeFreshSandboxState(now);
    const ownOffer = state.offers.find((o) => o.mentorId === 'member-gaurav')!;
    const res = bookSession(state, 'member-gaurav', ownOffer.id, ownOffer.slots[0].id, now);
    const passed = !res.ok && res.code === 'OWN_OFFER';
    results.push({
      id: 'T3',
      name: 'Book your own skill offer (reject)',
      passed,
      detail: passed
        ? `Rejected with code ${res.code} as expected.`
        : `Expected OWN_OFFER rejection, got ok=${res.ok} (${res.code}).`,
    });
  }

  // Scenario 4: Book an already-taken slot -> reject
  {
    const state = makeFreshSandboxState(now);
    const offer = state.offers.find((o) => o.id === 'offer-java-oop')!;
    const slotId = offer.slots[0].id;
    const first = bookSession(state, 'member-gaurav', offer.id, slotId, now);
    const second = bookSession(first.state, 'member-priya', offer.id, slotId, now);
    const passed = first.ok && !second.ok && second.code === 'SLOT_UNAVAILABLE';
    results.push({
      id: 'T4',
      name: 'Book an already-taken slot (reject)',
      passed,
      detail: passed
        ? `First booking succeeded; second attempt blocked with ${second.code}.`
        : `Expected SLOT_UNAVAILABLE, got first=${first.ok}, second=${second.ok} (${second.code}).`,
    });
  }

  // Scenario 5: Try a fourth active booking -> reject (max 3 active)
  {
    let state = makeFreshSandboxState(now);
    const twOffer = state.offers.find((o) => o.id === 'offer-tailwind-responsive')!; // 1 credit
    const pitchOffer = state.offers.find((o) => o.id === 'offer-hackathon-pitch')!; // 1 credit
    const figmaOffer = state.offers.find((o) => o.id === 'offer-figma-systems')!; // 2 credits
    const gitOffer = state.offers.find((o) => o.id === 'offer-git-docker')!; // 2 credits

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
      name: 'Attempt a fourth active booking (reject at 3/3 limit)',
      passed,
      detail: passed
        ? `3 bookings succeeded; 4th booking blocked with ${b4.code}.`
        : `Expected MAX_ACTIVE_BOOKINGS, got b1=${b1.ok}, b2=${b2.ok}, b3=${b3.ok}, b4=${b4.ok} (${b4.code}).`,
    });
  }

  // Scenario 6: Overlapping time slot -> reject
  {
    const state = makeFreshSandboxState(now);
    // Tailwind slot 0 and Figma slot 0 both start at anchor + 5h
    const twOffer = state.offers.find((o) => o.id === 'offer-tailwind-responsive')!;
    const figmaOffer = state.offers.find((o) => o.id === 'offer-figma-systems')!;
    const b1 = bookSession(state, 'member-gaurav', twOffer.id, twOffer.slots[0].id, now);
    const b2 = bookSession(b1.state, 'member-gaurav', figmaOffer.id, figmaOffer.slots[0].id, now);
    const passed = b1.ok && !b2.ok && b2.code === 'OVERLAPPING_SESSION';
    results.push({
      id: 'T6',
      name: 'Book an overlapping time slot (reject)',
      passed,
      detail: passed
        ? `Overlap detected and blocked with ${b2.code}.`
        : `Expected OVERLAPPING_SESSION, got b1=${b1.ok}, b2=${b2.ok} (${b2.code}).`,
    });
  }

  // Scenario 7: Cancellation refund policy (>=2h 100%, <2h 50% rounded down) & slot release
  {
    const state = makeFreshSandboxState(now);
    const javaOffer = state.offers.find((o) => o.id === 'offer-java-oop')!; // 3 credits
    const slot = javaOffer.slots[0];
    const booked = bookSession(state, 'member-gaurav', javaOffer.id, slot.id, now);
    const oneHourBefore = new Date(new Date(slot.startTime).getTime() - 60 * 60 * 1000);
    const cancelled = cancelBooking(booked.state, 'member-gaurav', booked.data!.id, oneHourBefore);
    const balAfter = getMemberBalance(cancelled.state, 'member-gaurav');
    const releasedSlot = cancelled.state.offers
      .find((o) => o.id === javaOffer.id)!
      .slots.find((s) => s.id === slot.id)!;

    // 10 - 3 + floor(3 * 0.5) = 10 - 3 + 1 = 8
    const passed =
      cancelled.ok &&
      cancelled.data?.refundCredits === 1 &&
      balAfter === 8 &&
      !releasedSlot.isBooked;
    results.push({
      id: 'T7',
      name: 'Cancel 3-credit session 1h before start (1 credit refunded & slot released)',
      passed,
      detail: passed
        ? `Refunded ${cancelled.data?.refundCredits} credit (50% rounded down); balance is ${balAfter}; slot released.`
        : `Expected refund 1 & balance 8, got refund=${cancelled.data?.refundCredits}, balance=${balAfter}.`,
    });
  }

  // Scenario 8: Mentor Desk completion timing, credit payout, and single-rating rule
  {
    const state = makeFreshSandboxState(now);
    const javaOffer = state.offers.find((o) => o.id === 'offer-java-oop')!; // mentor: Rahul, 3 credits
    const slot = javaOffer.slots[0];
    const booked = bookSession(state, 'member-gaurav', javaOffer.id, slot.id, now);
    const bookingId = booked.data!.id;

    const earlyAttempt = completeSession(booked.state, 'member-rahul', bookingId, now);
    const afterStart = new Date(new Date(slot.startTime).getTime() + 10 * 60 * 1000);
    const completed = completeSession(booked.state, 'member-rahul', bookingId, afterStart);
    const rahulBal = getMemberBalance(completed.state, 'member-rahul'); // 10 + 3 = 13

    const firstRate = rateCompletedSession(completed.state, 'member-gaurav', bookingId, 5, 'Great!', afterStart);
    const secondRate = rateCompletedSession(firstRate.state, 'member-gaurav', bookingId, 4, 'Again', afterStart);

    const walletCheck = getMemberWalletSummary(firstRate.state, 'member-rahul');
    const passed =
      !earlyAttempt.ok &&
      earlyAttempt.code === 'TOO_EARLY' &&
      completed.ok &&
      rahulBal === STARTING_CREDITS + 3 &&
      firstRate.ok &&
      !secondRate.ok &&
      secondRate.code === 'ALREADY_RATED' &&
      walletCheck.isLedgerAccurate;

    results.push({
      id: 'T8',
      name: 'Mentor completion timing, payout ledger accuracy, and single-rating guard',
      passed,
      detail: passed
        ? `Blocked early completion (${earlyAttempt.code}), credited Rahul to ${rahulBal}, accepted 1st rating & blocked 2nd (${secondRate.code}).`
        : `Check failed: early=${earlyAttempt.code}, completed=${completed.ok}, rahulBal=${rahulBal}, rate2=${secondRate.code}.`,
    });
  }

  // Scenario 9: Mentor Desk offer validation rejects empty title / invalid cost / missing slots
  {
    const state = makeFreshSandboxState(now);
    const badOffer = createSkillOffer(
      state,
      'member-gaurav',
      {
        title: '',
        description: 'Short',
        category: 'Programming',
        level: 'Beginner',
        duration: 60,
        creditCost: 7,
        slotStartTimes: [],
      },
      now
    );
    const validOffer = createSkillOffer(
      state,
      'member-gaurav',
      {
        title: 'Graph Algorithms Intensive',
        description: 'Practice BFS, DFS, and Dijkstra with step-by-step Python tracing.',
        category: 'Programming',
        level: 'Intermediate',
        duration: 60,
        creditCost: 3,
        slotStartTimes: [new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString()],
      },
      now
    );
    const passed = !badOffer.ok && validOffer.ok;
    results.push({
      id: 'T9',
      name: 'Mentor Desk rejects invalid offers and publishes valid offers',
      passed,
      detail: passed
        ? `Invalid offer rejected (${badOffer.code}); valid offer ${validOffer.data?.id} published.`
        : `Expected invalid rejection and valid publish.`,
    });
  }

  return results;
}
