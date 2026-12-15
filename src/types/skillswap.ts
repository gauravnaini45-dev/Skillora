export type SkillCategory =
  | 'Programming'
  | 'Design'
  | 'Web Development'
  | 'Data & Analytics'
  | 'Mobile & Cloud'
  | 'Career & Communication';

export type SkillLevel = 'Beginner' | 'Intermediate' | 'Advanced';

export type SessionDuration = 30 | 60;

export type BookingStatus = 'Booked' | 'Completed' | 'Cancelled';

export type TransactionType = 'Booking' | 'Refund' | 'Earning';

export type NavSection =
  | 'dashboard'
  | 'marketplace'
  | 'sessions'
  | 'mentor-desk'
  | 'wallet'
  | 'achievements'
  | 'leaderboard'
  | 'settings';

export interface Member {
  id: string;
  name: string;
  roleSummary: string;
  bio: string;
  avatarUrl?: string;
  initials: string;
  accentColor: string;
  primaryTeaching: string;
  primaryLearning: string;
  rollNumber?: string;
  isSelectableDemoMember: boolean;
}

export interface TimeSlot {
  id: string;
  startTime: string; // ISO 8601
  endTime: string; // ISO 8601
  isBooked: boolean;
  bookedByBookingId?: string;
}

export interface OfferRating {
  bookingId: string;
  learnerId: string;
  learnerName: string;
  score: number; // 1-5
  comment?: string;
  createdAt: string;
}

export interface SkillOffer {
  id: string;
  title: string;
  description: string;
  mentorId: string;
  mentorName: string;
  category: SkillCategory;
  level: SkillLevel;
  duration: SessionDuration;
  creditCost: number; // 1-5 integer
  ratings: OfferRating[];
  averageRating: number;
  slots: TimeSlot[];
  createdAt: string;
}

export interface Booking {
  id: string;
  offerId: string;
  slotId: string;
  skillTitle: string;
  category: SkillCategory;
  learnerId: string;
  learnerName: string;
  mentorId: string;
  mentorName: string;
  startTime: string;
  endTime: string;
  duration: SessionDuration;
  creditCost: number;
  status: BookingStatus;
  createdAt: string;
  completedAt?: string;
  cancelledAt?: string;
  refundCredits?: number;
  refundPercentage?: number;
  rating?: number;
  reviewComment?: string;
  ratedAt?: string;
}

export interface LedgerTransaction {
  id: string;
  idempotencyKey: string;
  memberId: string;
  type: TransactionType;
  amount: number; // negative for Booking, non-negative for Refund / Earning
  date: string; // ISO 8601
  bookingId: string;
  sessionTitle: string;
  description: string;
}

export interface SkillSwapState {
  version: number;
  activeMemberId: string;
  members: Member[];
  offers: SkillOffer[];
  bookings: Booking[];
  transactions: LedgerTransaction[];
  onboardingDismissed: Record<string, boolean>;
  lastUpdatedAt: string;
}

export interface WalletSummary {
  memberId: string;
  startingCredits: number;
  balance: number;
  totalEarned: number;
  totalSpent: number;
  totalRefunded: number;
  netLedgerDelta: number;
  isLedgerAccurate: boolean;
  transactions: LedgerTransaction[];
}

export type LevelName =
  | 'Beginner'
  | 'Explorer'
  | 'Skilled Learner'
  | 'Expert'
  | 'Master'
  | 'Grandmaster';

export interface LevelInfo {
  name: LevelName;
  index: number;
  minXp: number;
  nextLevelName: LevelName | null;
  nextLevelXp: number | null;
  progressPercent: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
}

export interface AchievementStatus {
  id: string;
  title: string;
  description: string;
  criteriaLabel: string;
  unlocked: boolean;
  progressCurrent: number;
  progressTarget: number;
  category: 'learning' | 'teaching' | 'milestone' | 'community';
}

export interface MemberGamification {
  memberId: string;
  totalXp: number;
  xpBreakdown: {
    learningXp: number;
    teachingXp: number;
    positiveFeedbackXp: number;
    reviewXp: number;
  };
  level: LevelInfo;
  achievements: AchievementStatus[];
  unlockedCount: number;
  streakDays: number;
  activeDatesCount: number;
  stats: {
    skillsLearnedCount: number;
    skillsLearnedTitles: string[];
    completedLearningCount: number;
    completedTeachingCount: number;
    totalCompletedSessions: number;
    activeBookingsCount: number;
    teachingHours: number;
    learningHours: number;
    creditsEarned: number;
    averageMentorRating: number | null;
    ratedTeachingCount: number;
    publishedOffersCount: number;
  };
}

export interface EngineResult<T = undefined> {
  ok: boolean;
  code?: string;
  error?: string;
  state: SkillSwapState;
  data?: T;
}

export interface CreateOfferInput {
  title: string;
  description: string;
  category: SkillCategory;
  level: SkillLevel;
  duration: SessionDuration;
  creditCost: number;
  slotStartTimes: string[]; // ISO strings
}

export interface CancellationPreview {
  bookingId: string;
  hoursUntilStart: number;
  refundPercentage: 100 | 50;
  refundCredits: number;
  policySummary: string;
}
