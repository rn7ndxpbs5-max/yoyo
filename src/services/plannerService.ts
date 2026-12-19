import {
  AdaptiveProfile,
  AppState,
  LessonItem,
  MoodEntry,
  PrivateDataState,
  StudySession,
  StudySessionType,
} from '../types/yoyo';
import {
  addDaysToKey,
  getDayOfWeekFromKey,
  getTodayKey,
  intervalsOverlap,
  minutesToTime,
  timeToMinutes,
} from '../utils/timeUtils';

export interface PlannerOptions {
  dateKey?: string;
  energyOverride?: number;
  sleepHoursOverride?: number;
  availableMinutesCap?: number;
  forceLight?: boolean;
}

function getEffectiveEnergy(state: AppState, dateKey: string, override?: number): number {
  if (override !== undefined) return override;
  const entry = [...state.moodLogs]
    .reverse()
    .find((m) => m.date === dateKey && !m.skipped);
  if (entry) return entry.energy;
  return 3;
}

function getEffectiveSleep(state: AppState, dateKey: string, override?: number): number {
  if (override !== undefined) return override;
  const entry = [...state.moodLogs].reverse().find((m) => m.date === dateKey);
  if (entry) return entry.sleepHours;
  const habit = state.habitsLogs[dateKey];
  if (habit) return habit.sleepHours;
  return state.preferences.targetSleepHours || 7.5;
}

function getLatestMood(state: AppState, dateKey: string): MoodEntry | undefined {
  return [...state.moodLogs].reverse().find((m) => m.date === dateKey && !m.skipped);
}

function findFreeWindow(
  busyIntervals: Array<{ start: string; end: string }>,
  preferredStartMin: number,
  durationMin: number,
  minHourMin = 7 * 60,
  maxHourMin = 22 * 60 + 30
): { startTime: string; endTime: string } | null {
  const candidates: number[] = [preferredStartMin];
  for (let t = minHourMin; t <= maxHourMin - durationMin; t += 15) {
    if (!candidates.includes(t)) candidates.push(t);
  }

  for (const startMin of candidates) {
    if (startMin < minHourMin || startMin + durationMin > maxHourMin) continue;
    const startStr = minutesToTime(startMin);
    const endStr = minutesToTime(startMin + durationMin);
    const hasConflict = busyIntervals.some((b) =>
      intervalsOverlap(startStr, endStr, b.start, b.end)
    );
    if (!hasConflict) {
      return { startTime: startStr, endTime: endStr };
    }
  }
  return null;
}

function getPreferredStartMinutes(state: AppState): number[] {
  const { preferredStudyTime } = state.preferences;
  const { completedMorningSessions, completedAfternoonSessions, completedEveningSessions } =
    state.adaptive;

  // Adaptive override if enough real usage data exists
  let effectivePref = preferredStudyTime;
  const total = completedMorningSessions + completedAfternoonSessions + completedEveningSessions;
  if (effectivePref === 'balanced' && total >= 6) {
    if (
      completedMorningSessions > completedAfternoonSessions &&
      completedMorningSessions > completedEveningSessions
    ) {
      effectivePref = 'morning';
    } else if (
      completedEveningSessions > completedMorningSessions &&
      completedEveningSessions > completedAfternoonSessions
    ) {
      effectivePref = 'evening';
    }
  }

  if (effectivePref === 'morning') return [8 * 60 + 30, 10 * 60, 13 * 60 + 30, 16 * 60, 19 * 60];
  if (effectivePref === 'afternoon') return [13 * 60 + 30, 15 * 60, 17 * 60, 10 * 60, 19 * 60];
  if (effectivePref === 'evening') return [17 * 60 + 30, 19 * 60 + 30, 21 * 60, 14 * 60, 10 * 60];
  return [10 * 60 + 15, 13 * 60 + 30, 16 * 60 + 30, 19 * 60 + 30, 21 * 60];
}

export function generateAdaptiveDayPlan(
  state: AppState,
  privateData: PrivateDataState,
  options: PlannerOptions = {}
): { sessions: StudySession[]; summary: string } {
  const dateKey = options.dateKey || getTodayKey();
  const dow = getDayOfWeekFromKey(dateKey);
  const energy = getEffectiveEnergy(state, dateKey, options.energyOverride);
  const sleep = getEffectiveSleep(state, dateKey, options.sleepHoursOverride);
  const latestMood = getLatestMood(state, dateKey);
  const isPeriodMode = privateData.periodModeActive;
  const isExhausted =
    options.forceLight ||
    energy <= 1 ||
    latestMood?.mood === 'cant_study' ||
    latestMood?.mood === 'tired' ||
    latestMood?.mood === 'need_me_time' ||
    sleep < 5.5;

  // Keep completed/active sessions untouched
  const keptSessions = state.studySessions.filter(
    (s) => s.date === dateKey && (s.status === 'completed' || s.status === 'active')
  );

  // Fixed lessons for the day (NEVER modified)
  const dayLessons: LessonItem[] = state.lessons.filter((l) => l.dayOfWeek === dow);
  const hasAfterMidnightLesson = dayLessons.some((l) => l.isAfterMidnight);

  const busyIntervals: Array<{ start: string; end: string }> = [
    ...dayLessons.map((l) => ({ start: l.startTime, end: l.endTime })),
    ...keptSessions.map((s) => ({ start: s.startTime, end: s.endTime })),
  ];

  // If today is today and current time has passed morning, start scheduling from current rounded 15 mins
  const now = new Date();
  const isToday = dateKey === getTodayKey(now);
  const nowMin = isToday ? Math.ceil((now.getHours() * 60 + now.getMinutes() + 10) / 15) * 15 : 8 * 60;
  const minStartMin = Math.max(hasAfterMidnightLesson ? 9 * 60 + 30 : 8 * 60, nowMin);

  // Determine focus and break lengths
  const baseFocus = state.adaptive.totalSessionsLogged >= 5
    ? Math.round((state.preferences.preferredFocusMinutes + state.adaptive.averageActualFocusMinutes) / 2)
    : state.preferences.preferredFocusMinutes;

  let focusMin = Math.max(25, Math.min(55, baseFocus));
  let breakMin = Math.max(10, state.preferences.preferredBreakMinutes);
  let maxSessions = 4;

  if (isPeriodMode) {
    focusMin = Math.min(focusMin, 35);
    breakMin = Math.max(breakMin, 20);
    maxSessions = 2;
  }

  if (isExhausted) {
    focusMin = 25;
    breakMin = 20;
    maxSessions = 2;
  } else if (energy === 2) {
    focusMin = 30;
    breakMin = 15;
    maxSessions = 2;
  } else if (energy === 3) {
    focusMin = Math.min(focusMin, 45);
    maxSessions = 3;
  } else if (energy >= 4 && !isPeriodMode) {
    focusMin = Math.max(focusMin, 45);
    maxSessions = 4;
  }

  if (options.availableMinutesCap && options.availableMinutesCap > 0) {
    const possible = Math.max(1, Math.floor(options.availableMinutesCap / (focusMin + breakMin)));
    maxSessions = Math.min(maxSessions, possible);
  }

  // Prioritize tasks realistically:
  // 1. Approaching exams (within 7 days)
  // 2. High-priority / due-soon homework
  // 3. Post-lesson review for today's lessons
  // 4. Subjects with lower understanding or unreviewed mistakes
  const candidates: Array<{
    subjectId: string;
    title: string;
    type: StudySessionType;
    priorityScore: number;
    linkedHomeworkId?: string;
    linkedExamId?: string;
  }> = [];

  const todayMs = new Date(`${dateKey}T00:00:00`).getTime();

  for (const exam of state.exams) {
    const examMs = new Date(exam.dateTime).getTime();
    const daysLeft = Math.ceil((examMs - todayMs) / (1000 * 60 * 60 * 24));
    if (daysLeft >= 0 && daysLeft <= 10 && exam.readiness < 5) {
      const subj = state.subjects.find((s) => s.id === exam.subjectId);
      candidates.push({
        subjectId: exam.subjectId,
        title: `مراجعة لامتحان ${subj?.name || ''} (${exam.title})`,
        type: isExhausted ? 'light_study' : 'practice',
        priorityScore: 100 - daysLeft * 5 + (5 - exam.readiness) * 4,
        linkedExamId: exam.id,
      });
    }
  }

  for (const hw of state.homework) {
    if (hw.status === 'done') continue;
    const subj = state.subjects.find((s) => s.id === hw.subjectId);
    const dueMs = new Date(`${hw.dueDate}T00:00:00`).getTime();
    const daysUntilDue = Math.ceil((dueMs - todayMs) / (1000 * 60 * 60 * 24));
    const prioBonus = hw.priority === 'high' ? 25 : hw.priority === 'medium' ? 12 : 4;
    const urgencyBonus = daysUntilDue <= 1 ? 30 : daysUntilDue <= 3 ? 15 : 5;
    candidates.push({
      subjectId: hw.subjectId,
      title: `واجب ${subj?.name || ''}: ${hw.title}`,
      type: isExhausted ? 'light_study' : 'focused',
      priorityScore: 50 + prioBonus + urgencyBonus,
      linkedHomeworkId: hw.id,
    });
  }

  for (const lesson of dayLessons) {
    const subj = state.subjects.find((s) => s.id === lesson.subjectId);
    candidates.push({
      subjectId: lesson.subjectId,
      title: `مراجعة خفيفة بعد حصة ${subj?.name || lesson.title}`,
      type: 'post_lesson_review',
      priorityScore: 45,
    });
  }

  // Mistakes review or lowest understanding subjects
  const sortedSubjects = [...state.subjects].sort(
    (a, b) => a.understandingLevel - b.understandingLevel
  );
  for (const subj of sortedSubjects) {
    const pendingMistakes = subj.mistakes.filter((m) => !m.reviewed);
    if (pendingMistakes.length > 0) {
      candidates.push({
        subjectId: subj.id,
        title: `مراجعة أخطاء ${subj.name}`,
        type: 'mistakes_review',
        priorityScore: 42 + pendingMistakes.length * 3,
      });
    } else {
      candidates.push({
        subjectId: subj.id,
        title: isExhausted ? `قراءة هادئة في ${subj.name}` : `مذاكرة مركزة: ${subj.name}`,
        type: isExhausted ? 'light_study' : dow === 5 ? 'weekly_review' : 'focused',
        priorityScore: 30 + (5 - subj.understandingLevel) * 6,
      });
    }
  }

  // Deduplicate by subject if we have plenty so day feels balanced
  candidates.sort((a, b) => b.priorityScore - a.priorityScore);
  const selectedTasks: typeof candidates = [];
  const usedSubjects = new Set<string>();
  for (const c of candidates) {
    if (selectedTasks.length >= maxSessions) break;
    if (!usedSubjects.has(c.subjectId) || candidates.length <= maxSessions) {
      selectedTasks.push(c);
      usedSubjects.add(c.subjectId);
    }
  }

  const preferredWindows = getPreferredStartMinutes(state);
  const generatedSessions: StudySession[] = [];

  for (let i = 0; i < selectedTasks.length; i++) {
    const task = selectedTasks[i];
    const targetStart = preferredWindows[i % preferredWindows.length];
    const slot = findFreeWindow(busyIntervals, targetStart, focusMin, minStartMin, 22 * 60 + 30);
    if (!slot) continue;

    busyIntervals.push({ start: slot.startTime, end: slot.endTime });
    const sessionId = `plan-${dateKey}-${i}-${Date.now()}`;
    generatedSessions.push({
      id: sessionId,
      date: dateKey,
      subjectId: task.subjectId,
      title: task.title,
      type: task.type,
      startTime: slot.startTime,
      endTime: slot.endTime,
      durationMinutes: focusMin,
      status: 'pending',
      linkedHomeworkId: task.linkedHomeworkId,
      linkedExamId: task.linkedExamId,
    });

    // Add gentle break right after study session if room allows
    const endMin = timeToMinutes(slot.endTime);
    const breakStart = minutesToTime(endMin);
    const breakEnd = minutesToTime(endMin + breakMin);
    const breakConflicts = busyIntervals.some((b) =>
      intervalsOverlap(breakStart, breakEnd, b.start, b.end)
    );
    if (!breakConflicts && endMin + breakMin <= 22 * 60 + 45) {
      busyIntervals.push({ start: breakStart, end: breakEnd });
      generatedSessions.push({
        id: `break-${dateKey}-${i}-${Date.now()}`,
        date: dateKey,
        title: isPeriodMode || isExhausted ? 'استراحة دافئة وهدوء 🍵' : 'استراحة وتجديد نشاط ♡',
        type: 'break',
        startTime: breakStart,
        endTime: breakEnd,
        durationMinutes: breakMin,
        status: 'pending',
      });
    }
  }

  const allTodaySessions = [...keptSessions, ...generatedSessions].sort(
    (a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)
  );

  let summary = '';
  if (isPeriodMode) {
    summary = `رتبتلكِ اليوم بوضع الراحة: ${selectedTasks.length} جلسات خفيفة (${focusMin} دقيقة) مع استراحات أطول بدون أي ضغط ♡`;
  } else if (isExhausted) {
    summary = `شايفة إن طاقتكِ محتاجة رفق النهارده، فاخترتلكِ ${selectedTasks.length} مهام خفيفة وبسيطة عشان ترتاحي وتنجزي بهدوء.`;
  } else {
    summary = `يومكِ اترتب! جهزتلكِ ${selectedTasks.length} جلسات متوازنة حول حصصكِ الثابتة مع فترات راحة مريحة.`;
  }

  return { sessions: allTodaySessions, summary };
}

/**
 * Realistically spreads missed or postponed sessions across upcoming 2-3 days
 * instead of dumping everything onto tomorrow.
 */
export function rebalanceRemainingSessions(
  state: AppState,
  sessionToMove: StudySession,
  reason: 'postponed' | 'missed' | 'low_energy'
): { updatedSessions: StudySession[]; message: string } {
  const baseDate = sessionToMove.date;
  const remainingToday = state.studySessions.filter(
    (s) => s.id !== sessionToMove.id && !(s.date === baseDate && s.type === 'break')
  );

  // Try placing on +1, +2, or +3 days depending on existing load (max 3 study sessions per day)
  let targetDate = addDaysToKey(baseDate, 1);
  for (let offset = 1; offset <= 3; offset++) {
    const candidateDate = addDaysToKey(baseDate, offset);
    const load = remainingToday.filter(
      (s) => s.date === candidateDate && s.type !== 'break' && s.status !== 'missed'
    ).length;
    if (load < 3) {
      targetDate = candidateDate;
      break;
    }
  }

  const dow = getDayOfWeekFromKey(targetDate);
  const busyIntervals = [
    ...state.lessons
      .filter((l) => l.dayOfWeek === dow)
      .map((l) => ({ start: l.startTime, end: l.endTime })),
    ...remainingToday
      .filter((s) => s.date === targetDate)
      .map((s) => ({ start: s.startTime, end: s.endTime })),
  ];

  const duration = reason === 'low_energy' ? Math.min(sessionToMove.durationMinutes, 30) : sessionToMove.durationMinutes;
  const slot = findFreeWindow(busyIntervals, 15 * 60, duration, 9 * 60, 22 * 60) || {
    startTime: '16:00',
    endTime: minutesToTime(16 * 60 + duration),
  };

  const movedSession: StudySession = {
    ...sessionToMove,
    id: `${sessionToMove.id}-rebal-${Date.now()}`,
    date: targetDate,
    startTime: slot.startTime,
    endTime: slot.endTime,
    durationMinutes: duration,
    status: 'pending',
    type: reason === 'low_energy' ? 'light_study' : sessionToMove.type,
  };

  const oldMarked: StudySession = {
    ...sessionToMove,
    status: reason === 'missed' ? 'missed' : 'postponed',
  };

  const updated = [
    ...state.studySessions.map((s) => (s.id === sessionToMove.id ? oldMarked : s)),
    movedSession,
  ];

  return {
    updatedSessions: updated,
    message: `ولا يهمكِ خالص ♡ نقلتلكِ "${sessionToMove.title}" ليوم ${targetDate} في وقت فاضي مناسب من غير زحمة.`,
  };
}

export function updateAdaptiveOnCompletion(
  adaptive: AdaptiveProfile,
  session: StudySession
): AdaptiveProfile {
  if (session.type === 'break') return adaptive;
  const hour = Number(session.startTime.split(':')[0] || 12);
  const isMorning = hour >= 5 && hour < 12;
  const isAfternoon = hour >= 12 && hour < 17;
  const prevTotal = adaptive.totalSessionsLogged;
  const newTotal = prevTotal + 1;
  const newAvgFocus = Math.round(
    (adaptive.averageActualFocusMinutes * prevTotal + session.durationMinutes) / newTotal
  );

  const nextSubjectTime = { ...adaptive.subjectTimeMinutes };
  if (session.subjectId) {
    nextSubjectTime[session.subjectId] =
      (nextSubjectTime[session.subjectId] || 0) + session.durationMinutes;
  }

  return {
    completedMorningSessions: adaptive.completedMorningSessions + (isMorning ? 1 : 0),
    completedAfternoonSessions: adaptive.completedAfternoonSessions + (isAfternoon ? 1 : 0),
    completedEveningSessions:
      adaptive.completedEveningSessions + (!isMorning && !isAfternoon ? 1 : 0),
    postponedCount: adaptive.postponedCount,
    averageActualFocusMinutes: newAvgFocus,
    totalSessionsLogged: newTotal,
    subjectTimeMinutes: nextSubjectTime,
    lastAdaptedAt: new Date().toISOString(),
  };
}
