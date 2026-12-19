import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Coffee,
  FastForward,
  Pause,
  Play,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  AppState,
  MoodEntry,
  MoodType,
  NavSection,
  PrivateDataState,
  StudySession,
} from '../types/yoyo';
import {
  formatArabicDate,
  formatCountdownMinutes,
  formatDurationArabic,
  formatTime12Arabic,
  getDayOfWeekFromKey,
  getDurationMinutes,
  getGreetingByHour,
  getTodayKey,
  timeToMinutes,
} from '../utils/timeUtils';

interface HomeDashboardProps {
  state: AppState;
  privateData: PrivateDataState;
  onOrganizeDay: () => void;
  onStartSession: (id: string) => void;
  onCompleteSession: (id: string) => void;
  onPostponeSession: (session: StudySession) => void;
  onSaveMood: (entry: Omit<MoodEntry, 'id' | 'timestamp'>) => void;
  onNavigate: (section: NavSection) => void;
}

const MOOD_OPTIONS: Array<{ value: MoodType; label: string }> = [
  { value: 'happy', label: 'سعيدة' },
  { value: 'excited', label: 'متحمسة' },
  { value: 'anxious', label: 'متوترة' },
  { value: 'sad', label: 'حزينة' },
  { value: 'tired', label: 'مرهقة' },
  { value: 'cant_study', label: 'مش قادرة أذاكر' },
  { value: 'need_me_time', label: 'محتاجة وقت لنفسي' },
];

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  state,
  privateData,
  onOrganizeDay,
  onStartSession,
  onCompleteSession,
  onPostponeSession,
  onSaveMood,
  onNavigate,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [heroImgError, setHeroImgError] = useState(false);
  const [activeTimerSeconds, setActiveTimerSeconds] = useState<number | null>(null);
  const [timerPaused, setTimerPaused] = useState(false);

  const todayKey = getTodayKey(now);
  const dow = getDayOfWeekFromKey(todayKey);
  const todayMood = useMemo(
    () => [...state.moodLogs].reverse().find((m) => m.date === todayKey),
    [state.moodLogs, todayKey]
  );

  const [selectedMood, setSelectedMood] = useState<MoodType | undefined>(todayMood?.mood);
  const [energy, setEnergy] = useState<number>(todayMood?.energy ?? 3);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(id);
  }, []);

  const todayLessons = useMemo(
    () =>
      state.lessons
        .filter((l) => l.dayOfWeek === dow)
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)),
    [state.lessons, dow]
  );

  const todaySessions = useMemo(
    () =>
      state.studySessions
        .filter((s) => s.date === todayKey && s.status !== 'postponed' && s.status !== 'missed')
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)),
    [state.studySessions, todayKey]
  );

  const activeSession = todaySessions.find((s) => s.status === 'active');

  useEffect(() => {
    if (!activeSession) {
      setActiveTimerSeconds(null);
      return;
    }
    setActiveTimerSeconds((prev) => (prev === null ? activeSession.durationMinutes * 60 : prev));
    setTimerPaused(false);
  }, [activeSession?.id, activeSession?.durationMinutes]);

  useEffect(() => {
    if (activeTimerSeconds === null || timerPaused || activeTimerSeconds <= 0) return;
    const t = setInterval(() => {
      setActiveTimerSeconds((s) => (s !== null && s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(t);
  }, [activeTimerSeconds, timerPaused]);

  const studyOnlySessions = todaySessions.filter((s) => s.type !== 'break');
  const breakSessions = todaySessions.filter((s) => s.type === 'break');
  const completedSessions = studyOnlySessions.filter((s) => s.status === 'completed');
  const plannedStudyMinutes = studyOnlySessions.reduce((acc, s) => acc + s.durationMinutes, 0);
  const plannedBreakMinutes = breakSessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  const completedHomeworkToday = state.homework.filter(
    (h) => h.status === 'done' && h.dueDate === todayKey
  ).length;
  const totalTasksDone = completedSessions.length + completedHomeworkToday;
  const totalPlannedTasks = Math.max(studyOnlySessions.length, 1);
  const progressPercent =
    studyOnlySessions.length === 0
      ? 0
      : Math.min(100, Math.round((completedSessions.length / totalPlannedTasks) * 100));

  // Determine Now & Next timeline items
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const timelineItems = useMemo(() => {
    const items: Array<{
      id: string;
      kind: 'lesson' | 'session';
      title: string;
      startTime: string;
      endTime: string;
      durationMinutes: number;
      status?: StudySession['status'];
      rawSession?: StudySession;
    }> = [
      ...todayLessons.map((l) => ({
        id: l.id,
        kind: 'lesson' as const,
        title: `حصة ${l.title}`,
        startTime: l.startTime,
        endTime: l.endTime,
        durationMinutes: getDurationMinutes(l.startTime, l.endTime),
      })),
      ...todaySessions.map((s) => ({
        id: s.id,
        kind: 'session' as const,
        title: s.title,
        startTime: s.startTime,
        endTime: s.endTime,
        durationMinutes: s.durationMinutes,
        status: s.status,
        rawSession: s,
      })),
    ];
    return items.sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  }, [todayLessons, todaySessions]);

  const currentItem =
    timelineItems.find((i) => i.status === 'active') ||
    timelineItems.find((item) => {
      const start = timeToMinutes(item.startTime);
      let end = timeToMinutes(item.endTime);
      if (end <= start) end += 1440;
      return nowMinutes >= start && nowMinutes < end && item.status !== 'completed';
    });

  const nextItem = timelineItems.find((item) => {
    if (currentItem && item.id === currentItem.id) return false;
    if (item.status === 'completed') return false;
    return timeToMinutes(item.startTime) > nowMinutes;
  });

  const greeting = getGreetingByHour(now.getHours());

  const encouragementMessage = useMemo(() => {
    if (privateData.periodModeActive) {
      return 'اليوم ده لراحتكِ وهدوءكِ يا يويو ♡ اعملي بس اللي تقدري عليه من غير أي ضغط، وكوباية حاجة دافئة هتفرق جدًا.';
    }
    if (todayMood && !todayMood.skipped) {
      if (todayMood.energy <= 2 || todayMood.mood === 'tired' || todayMood.mood === 'cant_study') {
        return 'مش كل الأيام لازم تبقى بأعلى إنتاجية. خطوة واحدة بسيطة النهارده كفاية جدًا، وبكرة طاقتكِ هترجع أحسن ♡';
      }
      if (todayMood.mood === 'anxious') {
        return 'خدي نفس عميق يا جميلة.. الدنيا أبسط لما نقسمها لحاجات صغيرة، وإحنا هنا بنرتبها سوا واحدة واحدة.';
      }
      if (todayMood.energy >= 4) {
        return 'طاقتكِ حلوة النهارده ما شاء الله! استغليها في جلسة تركيز لطيفة وبعدها كافئي نفسكِ ببريك مريح ♡';
      }
    }
    if (state.preferences.encouragementStyle === 'practical') {
      return 'نبدأ بأهم مهمة واحدة لمدة 45 دقيقة، وبعدها نرتاح 15 دقيقة.. البساطة بتنجز أكتر بكتير.';
    }
    return 'إنتِ بتعملي مجهود حقيقي كل يوم يا يويو، خدي يومكِ على إيقاعكِ الخاص وبكل لطف مع نفسكِ ♡';
  }, [privateData.periodModeActive, todayMood, state.preferences.encouragementStyle]);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-6">
      {/* Hero Greeting & Gentle Banner */}
      <section className="relative overflow-hidden rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 lg:p-8 flex flex-col justify-between gap-5">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#736480] dark:text-[#B4A6C2]">
                <span>{formatArabicDate(now)}</span>
                {privateData.periodModeActive && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#9D4E75] dark:text-[#F0B4CF] font-medium">وضع الراحة مفعّل</span>
                  </>
                )}
              </div>
              <h2 className="font-display font-bold text-2xl lg:text-3xl text-[#2A2133] dark:text-[#F4EFF8]">
                {greeting.title}
              </h2>
              <p className="text-sm lg:text-base text-[#5A4D66] dark:text-[#CFC4DC] leading-relaxed max-w-xl">
                {greeting.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOrganizeDay}
                className="px-5 py-2.5 rounded-2xl bg-[#9D5C8A] hover:bg-[#8A4D78] dark:bg-[#B874A5] dark:hover:bg-[#A66293] text-white text-sm font-medium min-h-[44px] flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 shadow-sm"
              >
                <Wand2 className="w-4 h-4" />
                <span>رتبيلي يومي ♡</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('assistant')}
                className="px-4 py-2.5 rounded-2xl border border-[#DFD2E8] dark:border-[#3E3352] text-[#4C3F58] dark:text-[#DFD4EC] hover:bg-[#F7F2FA] dark:hover:bg-[#272034] text-sm font-medium min-h-[44px] transition-colors whitespace-nowrap shrink-0"
              >
                احكي للمساعدة الذكية
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 relative min-h-[180px] lg:min-h-[240px]">
            {!heroImgError ? (
              <img
                src="/src/assets/images/yoyo_study_nook_1797539579449.jpg"
                alt="مكتب مذاكرة هادئ ليويو"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="w-full h-full object-cover lg:h-full"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#F3E8F6] via-[#FCECF3] to-[#F7F2EA] dark:from-[#2B2038] dark:via-[#322234] dark:to-[#241E2E] flex items-center justify-center p-6">
                <Sparkles className="w-10 h-10 text-[#9D5C8A]/50 dark:text-[#D79AC5]/50" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent flex items-end p-5">
              <p className="text-xs sm:text-sm text-white/95 leading-relaxed">
                {encouragementMessage}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Today Overview Strip (Clean 5 Metrics, Tabular Numerals) */}
      <section aria-label="ملخص اليوم" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4">
          <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">حصص اليوم</p>
          <p className="mt-1.5 font-display font-bold text-2xl tabular-nums text-[#2A2133] dark:text-[#F4EFF8]">
            {todayLessons.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4">
          <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">جلسات المذاكرة</p>
          <p className="mt-1.5 font-display font-bold text-2xl tabular-nums text-[#2A2133] dark:text-[#F4EFF8]">
            {studyOnlySessions.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4">
          <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">وقت الدراسة المخطط</p>
          <p className="mt-1.5 font-display font-bold text-xl tabular-nums text-[#2A2133] dark:text-[#F4EFF8]">
            {formatDurationArabic(plannedStudyMinutes)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4">
          <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">المهام المنجزة</p>
          <p className="mt-1.5 font-display font-bold text-2xl tabular-nums text-[#5D8A6B] dark:text-[#8DC49E]">
            {totalTasksDone}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4">
          <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">وقت الراحة</p>
          <p className="mt-1.5 font-display font-bold text-xl tabular-nums text-[#9D5C8A] dark:text-[#E5B2D6]">
            {formatDurationArabic(plannedBreakMinutes)}
          </p>
        </div>
      </section>

      {/* Main 2-Column Workspace: Now & Next + Gentle Mood Check-in */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Now & Next Card */}
        <section className="lg:col-span-7 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h3 className="font-display font-bold text-lg text-[#2A2133] dark:text-[#F4EFF8]">
                دلوقتي والخطوة الجاية
              </h3>
              <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">
                إيقاع يومكِ لحظة بلحظة
              </p>
            </div>
            <div className="text-left">
              <span className="text-xs text-[#736480] dark:text-[#B4A6C2] block">مؤشر الإنجاز اليومي</span>
              <span className="font-display font-bold text-lg tabular-nums text-[#9D5C8A] dark:text-[#E5B2D6]">
                {progressPercent}%
              </span>
            </div>
          </div>

          <div className="w-full h-2 rounded-full bg-[#F1EAF5] dark:bg-[#2C243A] overflow-hidden">
            <div
              className="h-full bg-[#9D5C8A] dark:bg-[#D79AC5] rounded-full transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Current Activity */}
          <div className="pt-2 border-t border-[#F0E9F5] dark:border-[#2E253B] space-y-3">
            <p className="text-xs font-medium text-[#736480] dark:text-[#B4A6C2]">النشاط الجاري الآن</p>
            {currentItem ? (
              <div className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h4 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
                      {currentItem.title}
                    </h4>
                    <p className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums mt-0.5">
                      {formatTime12Arabic(currentItem.startTime)} — {formatTime12Arabic(currentItem.endTime)} · {formatDurationArabic(currentItem.durationMinutes)}
                    </p>
                  </div>
                  {activeSession && activeTimerSeconds !== null && (
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-lg font-semibold tabular-nums text-[#9D5C8A] dark:text-[#E5B2D6]">
                        {formatTimer(activeTimerSeconds)}
                      </span>
                      <button
                        type="button"
                        onClick={() => setTimerPaused((p) => !p)}
                        aria-label={timerPaused ? 'استئناف المؤقت' : 'إيقاف مؤقت'}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl border border-[#EAE2F0] dark:border-[#3A2F4A]"
                      >
                        {timerPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                      </button>
                    </div>
                  )}
                </div>

                {currentItem.rawSession && (
                  <div className="flex flex-wrap items-center gap-2">
                    {currentItem.rawSession.status !== 'active' && (
                      <button
                        type="button"
                        onClick={() => onStartSession(currentItem.rawSession!.id)}
                        className="px-4 py-2 rounded-xl bg-[#9D5C8A] text-white text-xs font-medium min-h-[40px] flex items-center gap-1.5 hover:bg-[#8A4D78] transition-colors"
                      >
                        <Play className="w-3.5 h-3.5" />
                        <span>بدء النشاط</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onCompleteSession(currentItem.rawSession!.id)}
                      className="px-4 py-2 rounded-xl bg-[#5D8A6B] text-white text-xs font-medium min-h-[40px] flex items-center gap-1.5 hover:bg-[#4E775B] transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>إنهاء النشاط</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onPostponeSession(currentItem.rawSession!)}
                      className="px-4 py-2 rounded-xl border border-[#DFD2E8] dark:border-[#3E3352] text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC] min-h-[40px] flex items-center gap-1.5 hover:bg-[#F7F2FA] dark:hover:bg-[#272034] transition-colors"
                    >
                      <FastForward className="w-3.5 h-3.5" />
                      <span>تأجيل النشاط</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="py-2 flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm text-[#5A4D66] dark:text-[#CFC4DC]">
                  مفيش نشاط جاري في اللحظة دي — ده وقتكِ الحر للراحة أو بداية هادية.
                </p>
                {todaySessions.length === 0 && (
                  <button
                    type="button"
                    onClick={onOrganizeDay}
                    className="px-3.5 py-2 rounded-xl bg-[#F3E9F7] dark:bg-[#2E223D] text-[#7E4470] dark:text-[#E5B2D6] text-xs font-medium min-h-[40px]"
                  >
                    رتبيلي جلسات النهارده
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Next Upcoming Activity */}
          <div className="pt-4 border-t border-[#F0E9F5] dark:border-[#2E253B] space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#736480] dark:text-[#B4A6C2]">النشاط القادم</p>
              {nextItem && (
                <span className="text-xs font-medium text-[#9D5C8A] dark:text-[#E5B2D6] tabular-nums">
                  {formatCountdownMinutes(timeToMinutes(nextItem.startTime) - nowMinutes)}
                </span>
              )}
            </div>
            {nextItem ? (
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h4 className="font-semibold text-sm text-[#2A2133] dark:text-[#F4EFF8]">
                    {nextItem.title}
                  </h4>
                  <p className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums">
                    {formatTime12Arabic(nextItem.startTime)} · {formatDurationArabic(nextItem.durationMinutes)}
                  </p>
                </div>
                {nextItem.rawSession && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onStartSession(nextItem.rawSession!.id)}
                      className="px-3.5 py-2 rounded-xl bg-[#F3E9F7] dark:bg-[#2E223D] text-[#7E4470] dark:text-[#E5B2D6] text-xs font-medium min-h-[40px]"
                    >
                      بدء النشاط
                    </button>
                    <button
                      type="button"
                      onClick={() => onPostponeSession(nextItem.rawSession!)}
                      className="px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#3A2F4A] text-xs text-[#5A4D66] dark:text-[#CFC4DC] min-h-[40px]"
                    >
                      تأجيل
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-sm text-[#736480] dark:text-[#B4A6C2]">
                مفيش أنشطة مجدولة تانية باقية لليوم ♡
              </p>
            )}
          </div>
        </section>

        {/* My Mood & Energy Daily Gentle Check-in */}
        <section className="lg:col-span-5 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-lg text-[#2A2133] dark:text-[#F4EFF8]">
                عاملة إيه النهارده يا يويو؟
              </h3>
              <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">
                حالتكِ بتساعدني أختار لكِ أنسب إيقاع للمذاكرة والراحة
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onSaveMood({
                  date: todayKey,
                  energy: 3,
                  sleepHours: state.preferences.targetSleepHours,
                  skipped: true,
                })
              }
              className="text-xs text-[#736480] dark:text-[#B4A6C2] hover:underline whitespace-nowrap shrink-0 py-1"
            >
              تخطي اليوم
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {MOOD_OPTIONS.map((m) => {
              const active = selectedMood === m.value;
              return (
                <button
                  key={m.value}
                  type="button"
                  onClick={() => setSelectedMood(m.value)}
                  className={`px-3 py-2 rounded-xl text-xs font-medium min-h-[40px] border transition-colors ${
                    active
                      ? 'bg-[#9D5C8A] border-[#9D5C8A] text-white dark:bg-[#B874A5] dark:border-[#B874A5]'
                      : 'bg-[#FAF7FB] border-[#EAE2F0] text-[#4C3F58] dark:bg-[#251F31] dark:border-[#342B44] dark:text-[#D5C9E2]'
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#5A4D66] dark:text-[#CFC4DC] font-medium">مستوى الطاقة دلوقتي</span>
              <span className="tabular-nums font-semibold text-[#9D5C8A] dark:text-[#E5B2D6]">
                {energy} / 5
              </span>
            </div>
            <div className="grid grid-cols-5 gap-2">
              {[1, 2, 3, 4, 5].map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => setEnergy(lvl)}
                  className={`min-h-[42px] rounded-xl text-sm font-semibold tabular-nums border transition-colors ${
                    energy === lvl
                      ? 'bg-[#F3E9F7] border-[#9D5C8A] text-[#7E4470] dark:bg-[#35264A] dark:border-[#D79AC5] dark:text-[#F4EFF8]'
                      : 'border-[#EAE2F0] dark:border-[#342B44] text-[#6E5E7C] dark:text-[#A99BB8]'
                  }`}
                >
                  {lvl}
                </button>
              ))}
            </div>
            <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">
              {energy >= 4
                ? 'طاقة عالية: مناسبة لجلسات تركيز وحل أسئلة.'
                : energy === 3
                ? 'طاقة متوسطة: مهام متوازنة مع راحة منتظمة.'
                : energy === 2
                ? 'طاقة منخفضة: نكتفي بمذاكرة خفيفة واستراحات أطول.'
                : 'إرهاق شديد: الأولوية الكاملة لراحتكِ ونومكِ بدون جدول مكثف.'}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              onSaveMood({
                date: todayKey,
                mood: selectedMood,
                energy,
                sleepHours: state.preferences.targetSleepHours,
                skipped: false,
              })
            }
            className="w-full py-2.5 px-4 rounded-xl bg-[#2A2133] dark:bg-[#F3E9F7] text-white dark:text-[#2A2133] text-sm font-medium min-h-[44px] hover:opacity-90 transition-opacity"
          >
            حفظ حالتي وتكييف اليوم ♡
          </button>
        </section>
      </div>

      {/* Quick Daily Schedule & Smart Shortcuts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-8 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
              خريطة يومكِ النهارده
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('schedule')}
              className="text-xs font-medium text-[#9D5C8A] dark:text-[#E5B2D6] hover:underline"
            >
              عرض جدول الأسبوع كاملًا
            </button>
          </div>

          {timelineItems.length === 0 ? (
            <div className="py-8 text-center space-y-3">
              <p className="text-sm text-[#736480] dark:text-[#B4A6C2]">
                النهارده فاضي ومفيش أي جلسات مضافة لسه.
              </p>
              <button
                type="button"
                onClick={onOrganizeDay}
                className="px-4 py-2 rounded-xl bg-[#F3E9F7] dark:bg-[#2E223D] text-[#7E4470] dark:text-[#E5B2D6] text-xs font-medium min-h-[40px]"
              >
                اضغطي &quot;رتبيلي يومي ♡&quot; لتجهيز الخطة
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#F2ECF6] dark:divide-[#2D243B]">
              {timelineItems.map((item) => (
                <div key={item.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-[#F6EFFA] dark:bg-[#282036] flex items-center justify-center shrink-0 text-[#9D5C8A] dark:text-[#E5B2D6]">
                      {item.kind === 'lesson' ? (
                        <BookOpen className="w-4 h-4" />
                      ) : item.rawSession?.type === 'break' ? (
                        <Coffee className="w-4 h-4" />
                      ) : (
                        <Clock className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p
                        className={`text-sm font-medium truncate ${
                          item.status === 'completed'
                            ? 'line-through text-[#8D7F99] dark:text-[#7F728F]'
                            : 'text-[#2A2133] dark:text-[#F4EFF8]'
                        }`}
                      >
                        {item.title}
                      </p>
                      <p className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums">
                        {formatTime12Arabic(item.startTime)} — {formatTime12Arabic(item.endTime)} · {formatDurationArabic(item.durationMinutes)}
                      </p>
                    </div>
                  </div>
                  <div className="text-xs font-medium shrink-0">
                    {item.kind === 'lesson' ? (
                      <span className="text-[#7E57A6] dark:text-[#C4A5EA]">موعد ثابت</span>
                    ) : item.status === 'completed' ? (
                      <span className="text-[#5D8A6B] dark:text-[#8DC49E]">تم بحمد الله</span>
                    ) : item.status === 'active' ? (
                      <span className="text-[#9D5C8A] dark:text-[#E5B2D6]">جاري الآن</span>
                    ) : (
                      <span className="text-[#736480] dark:text-[#B4A6C2]">مجدول</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-4 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4">
          <h3 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
            حاجات سريعة تهمكِ اليوم
          </h3>
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => onNavigate('outfit')}
              className="w-full text-right p-3.5 rounded-2xl bg-[#FAF7FB] dark:bg-[#251F31] hover:bg-[#F3EBF7] dark:hover:bg-[#2E263C] transition-colors flex items-center justify-between min-h-[48px]"
            >
              <span className="text-sm font-medium">تجهيز الشنطة واللبس</span>
              <span className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums">
                {state.bagItems.filter((b) => b.checked).length}/{state.bagItems.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('exams')}
              className="w-full text-right p-3.5 rounded-2xl bg-[#FAF7FB] dark:bg-[#251F31] hover:bg-[#F3EBF7] dark:hover:bg-[#2E263C] transition-colors flex items-center justify-between min-h-[48px]"
            >
              <span className="text-sm font-medium">الواجبات والامتحانات</span>
              <span className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums">
                {state.homework.filter((h) => h.status !== 'done').length} واجب منتظر
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('selfcare')}
              className="w-full text-right p-3.5 rounded-2xl bg-[#FAF7FB] dark:bg-[#251F31] hover:bg-[#F3EBF7] dark:hover:bg-[#2E263C] transition-colors flex items-center justify-between min-h-[48px]"
            >
              <span className="text-sm font-medium">روتين العناية والشرب</span>
              <span className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums">
                {state.selfCareTasks.filter((t) => t.done).length}/{state.selfCareTasks.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('memories')}
              className="w-full text-right p-3.5 rounded-2xl bg-[#FAF7FB] dark:bg-[#251F31] hover:bg-[#F3EBF7] dark:hover:bg-[#2E263C] transition-colors flex items-center justify-between min-h-[48px]"
            >
              <span className="text-sm font-medium">سجلي لحظة حلوة النهارده</span>
              <span className="text-xs text-[#9D5C8A] dark:text-[#E5B2D6]">ذكرياتي</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
