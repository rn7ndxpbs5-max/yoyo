import { ActivityType, LessonItem, StudySession } from '../types/yoyo';

export const ARABIC_DAYS = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

// Display order starting Saturday (standard Egyptian week)
export const EGYPT_WEEK_ORDER = [6, 0, 1, 2, 3, 4, 5];

export function getTodayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysToKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getTodayKey(dt);
}

export function getDayOfWeekFromKey(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

export function formatArabicDate(date: Date = new Date()): string {
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(date);
  } catch {
    return `${ARABIC_DAYS[date.getDay()]} ${date.getDate()}/${date.getMonth() + 1}/${date.getFullYear()}`;
  }
}

export function formatShortArabicDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  try {
    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    }).format(date);
  } catch {
    return `${ARABIC_DAYS[date.getDay()]} ${d}/${m}`;
  }
}

export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function minutesToTime(totalMins: number): string {
  const normalized = ((totalMins % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function formatTime12Arabic(hhmm: string): string {
  const [hRaw, mRaw] = hhmm.split(':').map(Number);
  const h = hRaw ?? 0;
  const m = mRaw ?? 0;
  const mStr = String(m).padStart(2, '0');
  if (h === 0) return `12:${mStr} صباحًا`;
  if (h < 12) return `${h}:${mStr} صباحًا`;
  if (h === 12) return `12:${mStr} ظهرًا`;
  return `${h - 12}:${mStr} مساءً`;
}

export function getDurationMinutes(startTime: string, endTime: string): number {
  const start = timeToMinutes(startTime);
  let end = timeToMinutes(endTime);
  if (end <= start) end += 1440;
  return end - start;
}

export function formatDurationArabic(minutes: number): string {
  if (minutes <= 0) return '0 دقيقة';
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hrs === 0) return `${mins} دقيقة`;
  if (hrs === 1 && mins === 0) return 'ساعة';
  if (hrs === 2 && mins === 0) return 'ساعتان';
  if (hrs === 1 && mins === 30) return 'ساعة ونصف';
  if (hrs === 2 && mins === 30) return 'ساعتان ونصف';
  if (mins === 0) return `${hrs} ساعات`;
  return `${hrs} س و ${mins} د`;
}

export function getGreetingByHour(hour: number): {
  title: string;
  subtitle: string;
} {
  if (hour >= 5 && hour < 12) {
    return {
      title: 'صباح الخير يا يويو ♡',
      subtitle: 'يوم جديد وفرصة جديدة.. خدي يومكِ واحدة واحدة وبكل هدوء.',
    };
  }
  if (hour >= 12 && hour < 17) {
    return {
      title: 'أهلًا يا يويو، يومكِ لطيف ♡',
      subtitle: 'أتمنى يكون يومكِ خفيف ولطيف، وافتكري دايمًا تاخدي نفس وتستريحي.',
    };
  }
  if (hour >= 17 && hour < 22) {
    return {
      title: 'مساء الخير يا جميلة ♡',
      subtitle: 'إيه أخبار يومكِ لحد دلوقتي؟ أي خطوة صغيرة عملتيها النهارده ليها قيمة.',
    };
  }
  return {
    title: 'هدوء الليل يا يويو ♡',
    subtitle: 'أتمنى يكون يومكِ كان لطيف عليكِ، واهتمي براحتكِ ونومكِ النهارده.',
  };
}

export interface ConflictPair {
  itemA: string;
  itemB: string;
  timeRange: string;
}

export function intervalsOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string
): boolean {
  const sA = timeToMinutes(startA);
  let eA = timeToMinutes(endA);
  if (eA <= sA) eA += 1440;

  const sB = timeToMinutes(startB);
  let eB = timeToMinutes(endB);
  if (eB <= sB) eB += 1440;

  return sA < eB && sB < eA;
}

export function detectLessonConflicts(lessons: LessonItem[], dayOfWeek: number): ConflictPair[] {
  const dayLessons = lessons.filter((l) => l.dayOfWeek === dayOfWeek);
  const conflicts: ConflictPair[] = [];
  for (let i = 0; i < dayLessons.length; i++) {
    for (let j = i + 1; j < dayLessons.length; j++) {
      const a = dayLessons[i];
      const b = dayLessons[j];
      if (intervalsOverlap(a.startTime, a.endTime, b.startTime, b.endTime)) {
        conflicts.push({
          itemA: a.title,
          itemB: b.title,
          timeRange: `${formatTime12Arabic(a.startTime)} / ${formatTime12Arabic(b.startTime)}`,
        });
      }
    }
  }
  return conflicts;
}

export function detectDayScheduleConflicts(
  lessons: LessonItem[],
  sessions: StudySession[],
  dateKey: string
): ConflictPair[] {
  const dow = getDayOfWeekFromKey(dateKey);
  const dayLessons = lessons.filter((l) => l.dayOfWeek === dow);
  const daySessions = sessions.filter((s) => s.date === dateKey && s.status !== 'postponed' && s.status !== 'missed');

  const combined: Array<{ title: string; startTime: string; endTime: string }> = [
    ...dayLessons.map((l) => ({ title: l.title, startTime: l.startTime, endTime: l.endTime })),
    ...daySessions.map((s) => ({ title: s.title, startTime: s.startTime, endTime: s.endTime })),
  ];

  const conflicts: ConflictPair[] = [];
  for (let i = 0; i < combined.length; i++) {
    for (let j = i + 1; j < combined.length; j++) {
      if (intervalsOverlap(combined[i].startTime, combined[i].endTime, combined[j].startTime, combined[j].endTime)) {
        conflicts.push({
          itemA: combined[i].title,
          itemB: combined[j].title,
          timeRange: `${formatTime12Arabic(combined[i].startTime)} - ${formatTime12Arabic(combined[j].startTime)}`,
        });
      }
    }
  }
  return conflicts;
}

export function activityTypeLabel(type: ActivityType): string {
  switch (type) {
    case 'lesson':
      return 'حصة درس';
    case 'review':
      return 'مراجعة';
    case 'study':
      return 'جلسة مذاكرة';
    case 'personal':
      return 'نشاط شخصي';
  }
}

export function formatCountdownMinutes(diffMinutes: number): string {
  if (diffMinutes <= 0) return 'الآن';
  const hrs = Math.floor(diffMinutes / 60);
  const mins = diffMinutes % 60;
  if (hrs === 0) return `بعد ${mins} دقيقة`;
  if (mins === 0) return `بعد ${hrs} ساعة`;
  return `بعد ${hrs} ساعة و ${mins} دقيقة`;
}
