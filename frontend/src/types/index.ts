export type AccountStatus =
  | 'PENDING_VERIFICATION'
  | 'PENDING_APPROVAL'
  | 'ACTIVE'
  | 'EXPIRED'
  | 'REACTIVATION_PENDING'
  | 'DEACTIVATED'
  | 'REJECTED';

export type MembershipStatus = 'ACTIVE' | 'EXPIRED' | 'DEACTIVATED';
export type ReactivationStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type RequestType = 'INITIAL_ACTIVATION' | 'REACTIVATION';

export interface UserProfile {
  id: string;
  fullName: string;
  username?: string | null;
  email: string;
  mobileNumber?: string | null;
  coachName?: string | null;
  apName?: string | null;
  emailVerified: boolean;
  mobileVerified: boolean;
  accountStatus: AccountStatus;
  roles: string[];
  createdAt: string;
}

export type CoachApType = 'COACH' | 'AP';

export interface CoachApItem {
  id: string;
  type: CoachApType;
  name: string;
  createdAt: string;
}

export interface CoachApOptionsResponse {
  coaches: CoachApItem[];
  aps: CoachApItem[];
}

export interface AuthResponse {
  accessToken: string;
  tokenType: string;
  expiresInMs: number;
  user: UserProfile;
}

export interface Membership {
  id: string;
  userId: string;
  startAt: string;
  expiresAt: string;
  status: MembershipStatus;
  daysRemaining: number;
  notes?: string;
  createdAt: string;
}

export interface ReactivationRequest {
  id: string;
  userId: string;
  userFullName: string;
  userEmail: string;
  requestType: RequestType;
  status: ReactivationStatus;
  userNote?: string;
  adminNote?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface AdminOverview {
  totalUsers: number;
  activeUsers: number;
  expiredUsers: number;
  pendingVerificationUsers: number;
  pendingApprovalUsers: number;
  reactivationPendingUsers: number;
  deactivatedUsers: number;
  pendingRequests: number;
  totalMasteryCourses: number;
  totalLearningCompletions: number;
}

export type HabitOccurrenceType = 'SPECIFIC_DAYS' | 'TIMES_PER_WEEK';

export interface HabitAdminItem {
  id: string;
  title: string;
  description?: string | null;
  occurrenceType: HabitOccurrenceType;
  specificDays: number[];
  targetPerWeek?: number | null;
  displayOrder: number;
  active: boolean;
  updatedAt: string;
}

export interface TodayHabitItem {
  id: string;
  title: string;
  description?: string | null;
  occurrenceType: HabitOccurrenceType;
  specificDays: number[];
  targetPerWeek?: number | null;
  scheduledToday: boolean;
  completedToday: boolean;
  completedThisWeek: number;
  weeklyTarget: number;
}

export interface ToggleHabitResponse {
  habitId: string;
  date: string;
  completedToday: boolean;
  completedThisWeek: number;
  weeklyTarget: number;
}

export interface AdminUserHabitProgress {
  habitId: string;
  title: string;
  occurrenceType: HabitOccurrenceType;
  specificDays: number[];
  targetPerWeek?: number | null;
  active: boolean;
  scheduledToday: boolean;
  completedToday: boolean;
  completedThisWeek: number;
  weeklyTarget: number;
  weekDayStatuses: boolean[];
}

export interface AdminUserProgress {
  profile: UserProfile;
  currentMembership: Membership | null;
  membershipHistory: Membership[];
  recentYogaLogs: YogaLogItem[];
  masteryProgress: MasteryCourseSummary[];
  habitProgress: AdminUserHabitProgress[];
}

export interface YogaScheduleItem {
  id: string;
  weekday: number;
  title: string;
  description: string;
  educationalText: string;
  mediaType: MediaType;
  thumbnailUrl: string;
  videoUrl?: string;
}

export interface AuditLogItem {
  id: string;
  actorId?: string;
  action: string;
  targetType: string;
  targetId?: string;
  details?: string;
  createdAt: string;
}

export interface ApiErrorPayload {
  timestamp?: string;
  status?: number;
  error?: string;
  message?: string;
  fieldErrors?: Record<string, string>;
}

export interface CategorySummary {
  slug: string;
  title: string;
  description: string;
  moduleType: 'STATIC' | 'YOGA' | 'MASTERY';
  thumbnailUrl: string;
  accentColor: 'lime' | 'peach' | 'sky';
  displayOrder: number;
  locked: boolean;
}

export interface TodayActivityItem {
  id: string;
  title: string;
  subtitle: string;
  progressLabel: string;
  progressPercent: number;
  actionLabel: string;
  route: string;
  badgeTone: 'lime' | 'peach' | 'sky';
}

export interface LearningProgressSummary {
  overallPercent: number;
  completedSessions: number;
  totalAvailableSessions: number;
  yogaStreakDays: number;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  type: string;
  read: boolean;
  createdAt: string;
}

export interface DayCompletionSummary {
  date: string;
  allCompleted: boolean;
  completedTasks: number;
  totalTasks: number;
}

export interface UserDashboardResponse {
  user: UserProfile;
  membership: Membership | null;
  businessDateIst?: string;
  selectedDate?: string;
  todayActivities: TodayActivityItem[];
  todayHabits: TodayHabitItem[];
  weekSummaries?: DayCompletionSummary[];
  learningProgress: LearningProgressSummary;
  categories: CategorySummary[];
  unreadNotificationsCount: number;
  recentNotifications: NotificationItem[];
}

export type MediaType = 'IMAGE_PLACEHOLDER' | 'VIDEO';
export type PublicationStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';

export interface CategoryEntity {
  id: string;
  slug: string;
  name: string;
  description: string;
  moduleType: string;
  thumbnailUrl: string;
  accentColor: string;
  displayOrder: number;
  locked: boolean;
}

export interface ContentItemSummary {
  id: string;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  title: string;
  shortDescription: string;
  mediaType: MediaType;
  thumbnailUrl: string;
  displayOrder: number;
  publicationStatus: PublicationStatus;
  updatedAt: string;
}

export interface ContentItemDetail extends ContentItemSummary {
  detailedDescription: string;
  educationalText: string;
  videoUrl?: string;
  supportingResources?: string;
  createdAt: string;
}

export type SessionEligibilityState = 'AVAILABLE' | 'PENDING' | 'COMPLETED' | 'NOT_AVAILABLE';

export interface YogaSessionCard {
  scheduleId: string;
  sessionDate: string;
  weekdayName: string;
  title: string;
  description: string;
  educationalText: string;
  mediaType: MediaType;
  thumbnailUrl: string;
  videoUrl?: string;
  state: SessionEligibilityState;
  completedAt?: string;
}

export interface YogaTodayResponse {
  businessDateIst: string;
  todaySession: YogaSessionCard;
  yesterdayPendingSession: YogaSessionCard | null;
}

export interface YogaLogItem {
  id: string;
  sessionDate: string;
  weekdayName: string;
  title: string;
  status: string;
  completedAt: string;
}

export interface YogaWeekdayTitleItem {
  weekday: number;
  title: string;
}

export type SessionUnlockStatus = 'COMPLETED' | 'UNLOCKED' | 'LOCKED';

export interface MasteryCourseSummary {
  id: string;
  slug: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  totalSessions: number;
  completedSessions: number;
  progressPercent: number;
}

export interface MasterySessionSummary {
  id: string;
  sessionNumber: number;
  title: string;
  description: string;
  mediaType: MediaType;
  thumbnailUrl: string;
  unlockStatus: SessionUnlockStatus;
  completedAt?: string;
}

export interface MasteryCourseDetail extends MasteryCourseSummary {
  sessions: MasterySessionSummary[];
}

export interface MasterySessionDetail {
  id: string;
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  sessionNumber: number;
  title: string;
  description: string;
  educationalText: string;
  mediaType: MediaType;
  thumbnailUrl: string;
  videoUrl?: string;
  unlockStatus: SessionUnlockStatus;
  completedAt?: string;
}

export interface CourseProgress {
  courseId: string;
  courseSlug: string;
  totalSessions: number;
  completedSessions: number;
  progressPercent: number;
  nextUnlockedSessionId?: string;
}

export interface AdminMasterySession {
  id: string;
  courseId: string;
  courseSlug: string;
  courseTitle: string;
  sessionNumber: number;
  title: string;
  description: string;
  educationalText: string;
  mediaType: MediaType;
  thumbnailUrl: string;
  videoUrl?: string | null;
  displayOrder: number;
  publicationStatus: PublicationStatus;
  updatedAt: string;
}

export type SessionFeedbackType = 'YOGA' | 'MASTERY';

export interface SessionFeedbackItem {
  id: string;
  userId: string;
  userFullName: string;
  userEmail: string;
  sessionType: SessionFeedbackType;
  referenceId: string;
  sessionTitle: string;
  rating: number;
  feedbackText?: string | null;
  createdAt: string;
}
