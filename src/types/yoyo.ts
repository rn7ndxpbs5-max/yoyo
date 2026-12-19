export type NavSection =
  | 'home'
  | 'schedule'
  | 'study'
  | 'subjects'
  | 'exams'
  | 'prayer'
  | 'selfcare'
  | 'outfit'
  | 'life'
  | 'memories'
  | 'assistant'
  | 'stats'
  | 'settings';

export type ActivityType = 'lesson' | 'review' | 'study' | 'personal';

export interface LessonItem {
  id: string;
  subjectId: string;
  title: string;
  dayOfWeek: number; // 0 = Sunday ... 6 = Saturday
  startTime: string; // HH:mm (24h internal, displayed 12h Arabic)
  endTime: string;   // HH:mm
  activityType: ActivityType;
  location?: string;
  teacher?: string;
  isOriginal: boolean;
  isAfterMidnight?: boolean;
  notes?: string;
}

export type StudySessionType =
  | 'focused'
  | 'break'
  | 'post_lesson_review'
  | 'practice'
  | 'mistakes_review'
  | 'light_study'
  | 'weekly_review';

export type SessionStatus = 'pending' | 'active' | 'completed' | 'postponed' | 'missed';

export interface StudySession {
  id: string;
  date: string; // YYYY-MM-DD
  subjectId?: string;
  title: string;
  type: StudySessionType;
  startTime: string; // HH:mm
  endTime: string;   // HH:mm
  durationMinutes: number;
  status: SessionStatus;
  linkedHomeworkId?: string;
  linkedExamId?: string;
  notes?: string;
  completedAt?: string;
}

export interface SubjectLessonProgress {
  id: string;
  title: string;
  completed: boolean;
}

export interface SubjectMistake {
  id: string;
  topic: string;
  note: string;
  createdAt: string;
  reviewed: boolean;
}

export interface Subject {
  id: string;
  name: string;
  color: string;
  understandingLevel: number; // 1 to 5
  lessons: SubjectLessonProgress[];
  notes: string;
  mistakes: SubjectMistake[];
  bagEssentials: string[];
}

export type HomeworkPriority = 'high' | 'medium' | 'low';
export type HomeworkStatus = 'todo' | 'in_progress' | 'done';

export interface HomeworkItem {
  id: string;
  title: string;
  subjectId: string;
  dueDate: string; // YYYY-MM-DD
  priority: HomeworkPriority;
  status: HomeworkStatus;
  notes?: string;
  createdAt: string;
}

export interface ExamItem {
  id: string;
  title: string;
  subjectId: string;
  dateTime: string; // YYYY-MM-DDTHH:mm
  syllabus: string;
  readiness: number; // 1 to 5
  grade?: number;
  maxGrade?: number;
  notes?: string;
}

export type MoodType =
  | 'happy'
  | 'excited'
  | 'anxious'
  | 'sad'
  | 'tired'
  | 'cant_study'
  | 'need_me_time';

export interface MoodEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mood?: MoodType;
  energy: number; // 1 to 5
  sleepHours: number;
  skipped?: boolean;
  note?: string;
  timestamp: string;
}

export type PrayerName = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
export type PrayerStatus = 'done' | 'qada' | 'missed' | 'excused' | 'pending';

export interface DayPrayers {
  date: string;
  fajr: PrayerStatus;
  dhuhr: PrayerStatus;
  asr: PrayerStatus;
  maghrib: PrayerStatus;
  isha: PrayerStatus;
}

export interface CycleLog {
  id: string;
  startDate: string; // YYYY-MM-DD
  endDate?: string;  // YYYY-MM-DD
  notes?: string;
}

export interface PrivateNote {
  id: string;
  title: string;
  content: string;
  createdAt: string;
}

export interface PrivateDataState {
  pinHash?: string;
  periodModeActive: boolean;
  cycles: CycleLog[];
  privateNotes: PrivateNote[];
}

export type OutfitCategory =
  | 'lessons'
  | 'center'
  | 'outing'
  | 'home'
  | 'comfy'
  | 'winter'
  | 'summer';

export interface OutfitItem {
  id: string;
  name: string;
  category: OutfitCategory;
  description: string;
  imageDataUrl?: string;
  favorite: boolean;
  needsWashOrPrep: boolean;
  assignedDays: number[]; // 0..6
}

export interface BagChecklistItem {
  id: string;
  label: string;
  checked: boolean;
  subjectId?: string; // if linked to a specific subject
  isDefault?: boolean;
}

export interface CustomBagList {
  id: string;
  name: string;
  items: string[];
}

export interface SelfCareTask {
  id: string;
  period: 'morning' | 'evening';
  label: string;
  done: boolean;
}

export interface DailyHabitsLog {
  date: string;
  waterCups: number;
  sleepHours: number;
  lightMovement: boolean;
  balancedMeals: boolean;
  screenBreak: boolean;
}

export type LifeCategory =
  | 'family'
  | 'friends'
  | 'calls'
  | 'outing'
  | 'hobby'
  | 'movie'
  | 'shopping'
  | 'home_task';

export interface LifeActivity {
  id: string;
  title: string;
  category: LifeCategory;
  date: string;
  time?: string;
  done: boolean;
  notes?: string;
}

export interface ShoppingItem {
  id: string;
  name: string;
  bought: boolean;
  category?: string;
}

export interface ExpenseEntry {
  id: string;
  date: string;
  amount: number;
  reason: string;
  category: 'food' | 'transport' | 'study_supplies' | 'shopping' | 'selfcare' | 'other';
}

export interface MemoryEntry {
  id: string;
  date: string;
  bestMoment: string;
  smallWin: string;
  gratitude: string;
  imageDataUrl?: string;
  createdAt: string;
}

export type StudyTimePreference = 'morning' | 'afternoon' | 'evening' | 'balanced';
export type EncouragementStyle = 'gentle' | 'warm_friend' | 'practical';

export interface UserPreferences {
  preferredStudyTime: StudyTimePreference;
  preferredFocusMinutes: number; // e.g., 45
  preferredBreakMinutes: number; // e.g., 15
  targetSleepHours: number;
  encouragementStyle: EncouragementStyle;
  energizingActivities: string[];
  allowAIContextSharing: boolean; // never includes private period data unless explicitly chosen
  weatherCity: string;
  manualTempC: number;
  manualWeatherCondition: 'sunny' | 'mild' | 'cold' | 'rainy' | 'windy';
  prepOutfitReminderEnabled: boolean;
}

export interface AdaptiveProfile {
  completedMorningSessions: number;
  completedAfternoonSessions: number;
  completedEveningSessions: number;
  postponedCount: number;
  averageActualFocusMinutes: number;
  totalSessionsLogged: number;
  subjectTimeMinutes: Record<string, number>;
  lastAdaptedAt?: string;
}

export interface ReminderSettings {
  browserEnabled: boolean;
  lessonReminder: boolean;
  studyStartReminder: boolean;
  breakReminder: boolean;
  bagPrepReminder: boolean;
  examReminder: boolean;
  sleepReminder: boolean;
  bedtimeHour: string; // HH:mm
}

export interface ChatActionProposal {
  id: string;
  label: string;
  type: 'replan_light' | 'add_study_session' | 'add_break' | 'add_homework';
  payload?: {
    subjectId?: string;
    title?: string;
    durationMinutes?: number;
    sessionType?: StudySessionType;
  };
  applied?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  source?: 'gemini' | 'local';
  actions?: ChatActionProposal[];
}

export interface AppState {
  theme: 'light' | 'dark';
  lessons: LessonItem[];
  studySessions: StudySession[];
  subjects: Subject[];
  homework: HomeworkItem[];
  exams: ExamItem[];
  moodLogs: MoodEntry[];
  prayerLogs: Record<string, DayPrayers>; // keyed by YYYY-MM-DD
  outfits: OutfitItem[];
  bagItems: BagChecklistItem[];
  customBagLists: CustomBagList[];
  selfCareTasks: SelfCareTask[];
  selfCareDate: string;
  habitsLogs: Record<string, DailyHabitsLog>;
  lifeActivities: LifeActivity[];
  shoppingList: ShoppingItem[];
  expenses: ExpenseEntry[];
  memories: MemoryEntry[];
  preferences: UserPreferences;
  adaptive: AdaptiveProfile;
  reminders: ReminderSettings;
  chatMessages: ChatMessage[];
}
