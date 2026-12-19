import { useCallback, useEffect, useRef, useState } from 'react';
import { createInitialAppState, createInitialPrivateData, DEFAULT_LESSONS, DEFAULT_SELF_CARE_TASKS } from '../data/defaultData';
import {
  generateAdaptiveDayPlan,
  PlannerOptions,
  rebalanceRemainingSessions,
  updateAdaptiveOnCompletion,
} from '../services/plannerService';
import {
  clearAllLocalData,
  hashPin,
  loadAppState,
  loadPrivateData,
  saveAppState,
  savePrivateData,
} from '../services/storageService';
import {
  AppState,
  PrivateDataState,
  StudySession,
} from '../types/yoyo';
import { getDayOfWeekFromKey, getTodayKey, timeToMinutes } from '../utils/timeUtils';

export interface ToastNotice {
  id: string;
  message: string;
  tone?: 'info' | 'warm' | 'success';
}

export function useYoyoStore() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [privateData, setPrivateData] = useState<PrivateDataState>(() => loadPrivateData());
  const [toast, setToast] = useState<ToastNotice | null>(null);
  const [privateUnlocked, setPrivateUnlocked] = useState<boolean>(() => !loadPrivateData().pinHash);
  const notifiedKeysRef = useRef<Set<string>>(new Set());

  const showToast = useCallback((message: string, tone: ToastNotice['tone'] = 'warm') => {
    const id = `toast-${Date.now()}`;
    setToast({ id, message, tone });
    setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 4500);
  }, []);

  // Sync theme on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.theme]);

  // Reset daily self-care checklist when day rolls over
  useEffect(() => {
    const today = getTodayKey();
    if (state.selfCareDate !== today) {
      setState((prev) => ({
        ...prev,
        selfCareDate: today,
        selfCareTasks: prev.selfCareTasks.map((t) => ({ ...t, done: false })),
      }));
    }
  }, [state.selfCareDate]);

  // Persist app state automatically
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Persist private state automatically in separate localStorage key
  useEffect(() => {
    savePrivateData(privateData);
  }, [privateData]);

  // Gentle in-app & browser reminders check every 45 seconds
  useEffect(() => {
    const checkReminders = () => {
      if (privateData.periodModeActive) return; // Suppress disruptive reminders in period mode
      const now = new Date();
      const today = getTodayKey(now);
      const dow = getDayOfWeekFromKey(today);
      const nowMin = now.getHours() * 60 + now.getMinutes();

      const fireNotification = (key: string, title: string, body: string) => {
        if (notifiedKeysRef.current.has(key)) return;
        notifiedKeysRef.current.add(key);
        showToast(`${title} — ${body}`, 'info');
        if (
          state.reminders.browserEnabled &&
          typeof Notification !== 'undefined' &&
          Notification.permission === 'granted'
        ) {
          try {
            new Notification(title, { body });
          } catch {
            // Ignore browser notification exceptions
          }
        }
      };

      if (state.reminders.lessonReminder) {
        for (const lesson of state.lessons.filter((l) => l.dayOfWeek === dow)) {
          const diff = timeToMinutes(lesson.startTime) - nowMin;
          if (diff >= 10 && diff <= 20) {
            fireNotification(`lesson-${today}-${lesson.id}`, `تذكير بحصة ${lesson.title} ♡`, 'فاضل حوالي ربع ساعة على ميعاد الحصة، جهزي حاجتكِ بهدوء.');
          }
        }
      }

      if (state.reminders.studyStartReminder) {
        for (const sess of state.studySessions.filter((s) => s.date === today && s.status === 'pending' && s.type !== 'break')) {
          const diff = timeToMinutes(sess.startTime) - nowMin;
          if (diff >= 0 && diff <= 5) {
            fireNotification(`study-${today}-${sess.id}`, 'وقت بداية الجلسة ♡', `جاهزة نبدأ "${sess.title}" على مهلك؟`);
          }
        }
      }

      if (state.reminders.sleepReminder && state.reminders.bedtimeHour) {
        const bedDiff = timeToMinutes(state.reminders.bedtimeHour) - nowMin;
        if (bedDiff >= 0 && bedDiff <= 10) {
          fireNotification(`sleep-${today}`, 'وقت الراحة والنوم ♡', 'يلا نجهز اللبس والشنطة لبكرة وناخد نوم مريح.');
        }
      }
    };

    const timer = setInterval(checkReminders, 45000);
    return () => clearInterval(timer);
  }, [state.lessons, state.studySessions, state.reminders, privateData.periodModeActive, showToast]);

  const toggleTheme = useCallback(() => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  }, []);

  const organizeMyDay = useCallback(
    (options: PlannerOptions = {}) => {
      const targetDate = options.dateKey || getTodayKey();
      const { sessions, summary } = generateAdaptiveDayPlan(state, privateData, {
        ...options,
        dateKey: targetDate,
      });

      setState((prev) => ({
        ...prev,
        studySessions: [
          ...prev.studySessions.filter((s) => s.date !== targetDate),
          ...sessions,
        ],
      }));
      showToast(summary, 'success');
      return summary;
    },
    [state, privateData, showToast]
  );

  const startStudySession = useCallback(
    (sessionId: string) => {
      setState((prev) => ({
        ...prev,
        studySessions: prev.studySessions.map((s) =>
          s.id === sessionId
            ? { ...s, status: 'active' }
            : s.status === 'active'
            ? { ...s, status: 'pending' }
            : s
        ),
      }));
      showToast('بدأنا الجلسة! خدي راحتكِ وركزي بهدوء ♡', 'info');
    },
    [showToast]
  );

  const completeStudySession = useCallback(
    (sessionId: string) => {
      setState((prev) => {
        const target = prev.studySessions.find((s) => s.id === sessionId);
        if (!target) return prev;
        const nextAdaptive = updateAdaptiveOnCompletion(prev.adaptive, target);
        const nextHomework = target.linkedHomeworkId
          ? prev.homework.map((h) =>
              h.id === target.linkedHomeworkId ? { ...h, status: 'done' as const } : h
            )
          : prev.homework;

        return {
          ...prev,
          studySessions: prev.studySessions.map((s) =>
            s.id === sessionId
              ? { ...s, status: 'completed', completedAt: new Date().toISOString() }
              : s
          ),
          homework: nextHomework,
          adaptive: nextAdaptive,
        };
      });
      showToast('برافو يا يويو! إنجاز جميل جدًا ♡', 'success');
    },
    [showToast]
  );

  const postponeStudySession = useCallback(
    (session: StudySession, reason: 'postponed' | 'missed' | 'low_energy' = 'postponed') => {
      const { updatedSessions, message } = rebalanceRemainingSessions(state, session, reason);
      setState((prev) => ({
        ...prev,
        studySessions: updatedSessions,
        adaptive: {
          ...prev.adaptive,
          postponedCount: prev.adaptive.postponedCount + 1,
          lastAdaptedAt: new Date().toISOString(),
        },
      }));
      showToast(message, 'warm');
    },
    [state, showToast]
  );

  const togglePeriodMode = useCallback(
    (active: boolean) => {
      const today = getTodayKey();
      setPrivateData((prev) => {
        let nextCycles = [...prev.cycles];
        if (active) {
          const hasOpenCycle = nextCycles.some((c) => !c.endDate);
          if (!hasOpenCycle) {
            nextCycles.unshift({
              id: `cycle-${Date.now()}`,
              startDate: today,
              notes: '',
            });
          }
        } else {
          nextCycles = nextCycles.map((c) => (!c.endDate ? { ...c, endDate: today } : c));
        }
        return { ...prev, periodModeActive: active, cycles: nextCycles };
      });

      if (active) {
        // Soften today's study sessions automatically without guilt
        setState((prev) => {
          const todaySessions = prev.studySessions.filter((s) => s.date === today && s.status === 'pending');
          if (todaySessions.length > 0) {
            const softened = generateAdaptiveDayPlan(prev, { ...privateData, periodModeActive: true }, {
              dateKey: today,
              forceLight: true,
            });
            return {
              ...prev,
              studySessions: [
                ...prev.studySessions.filter((s) => s.date !== today),
                ...softened.sessions,
              ],
            };
          }
          return prev;
        });
        showToast('تم تفعيل وضع الراحة ♡ خففنا المهام وزودنا فترات الاسترخاء عشان ترتاحي.', 'warm');
      } else {
        showToast('تم إيقاف وضع الراحة، حمدلله على سلامتكِ ♡', 'info');
      }
    },
    [privateData, showToast]
  );

  const verifyPrivatePin = useCallback(
    async (pin: string): Promise<boolean> => {
      if (!privateData.pinHash) {
        setPrivateUnlocked(true);
        return true;
      }
      const hashed = await hashPin(pin);
      if (hashed === privateData.pinHash) {
        setPrivateUnlocked(true);
        return true;
      }
      return false;
    },
    [privateData.pinHash]
  );

  const setPrivatePin = useCallback(
    async (pin: string | null) => {
      if (!pin) {
        setPrivateData((prev) => ({ ...prev, pinHash: undefined }));
        setPrivateUnlocked(true);
        showToast('تم إلغاء قفل الخصوصية.', 'info');
        return;
      }
      const hashed = await hashPin(pin);
      setPrivateData((prev) => ({ ...prev, pinHash: hashed }));
      setPrivateUnlocked(true);
      showToast('تم حفظ رمز الحماية للخصوصية ♡', 'success');
    },
    [showToast]
  );

  const restoreOriginalLessons = useCallback(() => {
    setState((prev) => ({
      ...prev,
      lessons: DEFAULT_LESSONS,
    }));
    showToast('تمت استعادة مواعيد الدروس الأصلية كما هي ♡', 'info');
  }, [showToast]);

  const resetSelfCareDefaults = useCallback(() => {
    setState((prev) => ({
      ...prev,
      selfCareTasks: DEFAULT_SELF_CARE_TASKS,
    }));
  }, []);

  const clearEverything = useCallback(() => {
    clearAllLocalData();
    setState(createInitialAppState());
    setPrivateData(createInitialPrivateData());
    setPrivateUnlocked(true);
    showToast('تم مسح جميع البيانات المحلية والبدء من جديد.', 'info');
  }, [showToast]);

  return {
    state,
    setState,
    privateData,
    setPrivateData,
    privateUnlocked,
    setPrivateUnlocked,
    toast,
    showToast,
    toggleTheme,
    organizeMyDay,
    startStudySession,
    completeStudySession,
    postponeStudySession,
    togglePeriodMode,
    verifyPrivatePin,
    setPrivatePin,
    restoreOriginalLessons,
    resetSelfCareDefaults,
    clearEverything,
  };
}
