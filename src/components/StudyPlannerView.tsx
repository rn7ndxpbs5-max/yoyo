import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CalendarPlus,
  CheckCircle2,
  FastForward,
  Play,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { AppState, PrivateDataState, StudySession, StudySessionType } from '../types/yoyo';
import { PlannerOptions } from '../services/plannerService';
import {
  addDaysToKey,
  detectDayScheduleConflicts,
  formatDurationArabic,
  formatShortArabicDate,
  formatTime12Arabic,
  getDurationMinutes,
  getTodayKey,
  timeToMinutes,
} from '../utils/timeUtils';

interface StudyPlannerViewProps {
  state: AppState;
  privateData: PrivateDataState;
  onOrganizeDay: (options?: PlannerOptions) => void;
  onAddSession: (session: Omit<StudySession, 'id'>) => void;
  onStartSession: (id: string) => void;
  onCompleteSession: (id: string) => void;
  onPostponeSession: (session: StudySession, reason?: 'postponed' | 'missed' | 'low_energy') => void;
  onDeleteSession: (id: string) => void;
}

export function sessionTypeLabel(type: StudySessionType): string {
  switch (type) {
    case 'focused':
      return 'مذاكرة مركزة';
    case 'break':
      return 'راحة وتجديد';
    case 'post_lesson_review':
      return 'مراجعة بعد الحصة';
    case 'practice':
      return 'حل أسئلة';
    case 'mistakes_review':
      return 'مراجعة أخطاء';
    case 'light_study':
      return 'مذاكرة خفيفة';
    case 'weekly_review':
      return 'مراجعة أسبوعية';
  }
}

export const StudyPlannerView: React.FC<StudyPlannerViewProps> = ({
  state,
  privateData,
  onOrganizeDay,
  onAddSession,
  onStartSession,
  onCompleteSession,
  onPostponeSession,
  onDeleteSession,
}) => {
  const today = getTodayKey();
  const [selectedDate, setSelectedDate] = useState(today);
  const [energyInput, setEnergyInput] = useState(3);
  const [sleepInput, setSleepInput] = useState(state.preferences.targetSleepHours || 7.5);
  const [availableMinsInput, setAvailableMinsInput] = useState(180);

  const [newTitle, setNewTitle] = useState('');
  const [newSubjectId, setNewSubjectId] = useState(state.subjects[0]?.id || 'bio');
  const [newType, setNewType] = useState<StudySessionType>('focused');
  const [newStart, setNewStart] = useState('16:00');
  const [newEnd, setNewEnd] = useState('16:45');

  const weekDates = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysToKey(today, i)),
    [today]
  );

  const daySessions = useMemo(
    () =>
      state.studySessions
        .filter((s) => s.date === selectedDate)
        .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime)),
    [state.studySessions, selectedDate]
  );

  const conflicts = useMemo(
    () => detectDayScheduleConflicts(state.lessons, state.studySessions, selectedDate),
    [state.lessons, state.studySessions, selectedDate]
  );

  const handleGenerateWeekPlan = () => {
    for (let i = 0; i < 7; i++) {
      onOrganizeDay({
        dateKey: addDaysToKey(today, i),
        energyOverride: energyInput,
        sleepHoursOverride: sleepInput,
        availableMinutesCap: availableMinsInput,
      });
    }
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    const subj = state.subjects.find((s) => s.id === newSubjectId);
    const title =
      newTitle.trim() ||
      (newType === 'break' ? 'استراحة لطيفة ♡' : `${sessionTypeLabel(newType)}: ${subj?.name || ''}`);
    const durationMinutes = getDurationMinutes(newStart, newEnd);
    onAddSession({
      date: selectedDate,
      subjectId: newType === 'break' ? undefined : newSubjectId,
      title,
      type: newType,
      startTime: newStart,
      endTime: newEnd,
      durationMinutes,
      status: 'pending',
    });
    setNewTitle('');
  };

  return (
    <div className="space-y-6">
      {/* Smart Generator Controls */}
      <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg text-[#2A2133] dark:text-[#F4EFF8]">
              مخطط المذاكرة الذكي ♡
            </h2>
            <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">
              بيحسب دروسكِ الثابتة والواجبات والامتحانات وساعات نومكِ وطاقتكِ بدون أي ضغط
              {privateData.periodModeActive ? ' · وضع الراحة مفعّل' : ''}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() =>
                onOrganizeDay({
                  dateKey: selectedDate,
                  energyOverride: energyInput,
                  sleepHoursOverride: sleepInput,
                  availableMinutesCap: availableMinsInput,
                })
              }
              className="px-4 py-2.5 rounded-xl bg-[#9D5C8A] hover:bg-[#8A4D78] text-white text-xs font-medium min-h-[42px] flex items-center gap-1.5"
            >
              <Sparkles className="w-4 h-4" />
              <span>رتب جلسات اليوم المختار</span>
            </button>
            <button
              type="button"
              onClick={handleGenerateWeekPlan}
              className="px-4 py-2.5 rounded-xl border border-[#DFD2E8] dark:border-[#3E3352] text-xs font-medium text-[#4C3F58] dark:text-[#DFD4EC] hover:bg-[#FAF7FB] dark:hover:bg-[#272034] min-h-[42px] flex items-center gap-1.5"
            >
              <CalendarPlus className="w-4 h-4" />
              <span>خطة 7 أيام كاملة</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-[#F0E9F5] dark:border-[#2E253B]">
          <div>
            <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1.5">
              مستوى طاقتكِ ({energyInput}/5)
            </label>
            <input
              type="range"
              min={1}
              max={5}
              value={energyInput}
              onChange={(e) => setEnergyInput(Number(e.target.value))}
              className="w-full accent-[#9D5C8A]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1.5">
              ساعات النوم ({sleepInput} ساعة)
            </label>
            <input
              type="range"
              min={4}
              max={10}
              step={0.5}
              value={sleepInput}
              onChange={(e) => setSleepInput(Number(e.target.value))}
              className="w-full accent-[#9D5C8A]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1.5">
              الوقت المتاح للمذاكرة اليوم
            </label>
            <select
              value={availableMinsInput}
              onChange={(e) => setAvailableMinsInput(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            >
              <option value={60}>ساعة واحدة (خفيف)</option>
              <option value={120}>ساعتان</option>
              <option value={180}>3 ساعات متوازنة</option>
              <option value={240}>4 ساعات</option>
            </select>
          </div>
        </div>

        {/* Date Selector Strip */}
        <div className="flex gap-2 overflow-x-auto pb-1">
          {weekDates.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setSelectedDate(d)}
              className={`px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 min-h-[40px] transition-colors ${
                selectedDate === d
                  ? 'bg-[#9D5C8A] text-white'
                  : 'bg-[#FAF7FB] dark:bg-[#251F31] text-[#5A4D66] dark:text-[#CFC4DC]'
              }`}
            >
              {d === today ? 'اليوم · ' : ''}
              {formatShortArabicDate(d)}
            </button>
          ))}
        </div>
      </section>

      {conflicts.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-[#E7B6A8] dark:border-[#6E3B33] bg-[#FFF5F2] dark:bg-[#2F1D1B] p-4 flex items-start gap-3 text-sm"
        >
          <AlertTriangle className="w-5 h-5 text-[#B45339] shrink-0" />
          <div>
            <p className="font-semibold text-[#8E3C26] dark:text-[#F4B4A2]">
              تنبيه تعارض في يوم {formatShortArabicDate(selectedDate)}
            </p>
            {conflicts.map((c, i) => (
              <p key={i} className="text-xs text-[#733524] dark:text-[#E5B7AB]">
                تعارض بين &quot;{c.itemA}&quot; و &quot;{c.itemB}&quot;
              </p>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Sessions Timeline */}
        <section className="lg:col-span-8 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
              جلسات يوم {formatShortArabicDate(selectedDate)}
            </h3>
            <span className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums">
              {daySessions.filter((s) => s.status === 'completed').length} / {daySessions.length} مكتملة
            </span>
          </div>

          {daySessions.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <p className="text-sm text-[#736480] dark:text-[#B4A6C2]">
                مفيش جلسات مضافة لليوم ده لسه.
              </p>
              <button
                type="button"
                onClick={() => onOrganizeDay({ dateKey: selectedDate, energyOverride: energyInput })}
                className="px-4 py-2 rounded-xl bg-[#F3E9F7] dark:bg-[#2E223D] text-[#7E4470] dark:text-[#E5B2D6] text-xs font-medium min-h-[40px]"
              >
                جهزيلي جلسات اليوم تلقائيًا ♡
              </button>
            </div>
          ) : (
            <div className="divide-y divide-[#F2ECF6] dark:divide-[#2D243B]">
              {daySessions.map((sess) => {
                const subj = state.subjects.find((s) => s.id === sess.subjectId);
                return (
                  <div key={sess.id} className="py-4 first:pt-1 last:pb-1 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: subj?.color || '#C27494' }}
                        />
                        <h4
                          className={`font-semibold text-sm ${
                            sess.status === 'completed'
                              ? 'line-through text-[#8D7F99] dark:text-[#7F728F]'
                              : 'text-[#2A2133] dark:text-[#F4EFF8]'
                          }`}
                        >
                          {sess.title}
                        </h4>
                      </div>
                      <p className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums">
                        {sessionTypeLabel(sess.type)} · {formatTime12Arabic(sess.startTime)} — {formatTime12Arabic(sess.endTime)} · {formatDurationArabic(sess.durationMinutes)}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {sess.status !== 'completed' && sess.status !== 'postponed' && sess.status !== 'missed' && (
                        <>
                          {sess.status !== 'active' && (
                            <button
                              type="button"
                              onClick={() => onStartSession(sess.id)}
                              className="px-3 py-1.5 rounded-xl bg-[#F3E9F7] dark:bg-[#2E223D] text-[#7E4470] dark:text-[#E5B2D6] text-xs font-medium min-h-[36px] flex items-center gap-1"
                            >
                              <Play className="w-3.5 h-3.5" />
                              <span>ابدئي</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onCompleteSession(sess.id)}
                            className="px-3 py-1.5 rounded-xl bg-[#EBF5F0] dark:bg-[#1F3528] text-[#457253] dark:text-[#96CEAA] text-xs font-medium min-h-[36px] flex items-center gap-1"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>تم</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onPostponeSession(sess, 'postponed')}
                            className="px-3 py-1.5 rounded-xl border border-[#EAE2F0] dark:border-[#3A2F4A] text-xs text-[#5A4D66] dark:text-[#CFC4DC] min-h-[36px] flex items-center gap-1"
                          >
                            <FastForward className="w-3.5 h-3.5" />
                            <span>تأجيل ذكي</span>
                          </button>
                        </>
                      )}
                      {sess.status === 'completed' && (
                        <span className="text-xs font-medium text-[#5D8A6B] dark:text-[#8DC49E] px-2">
                          مكتملة ♡
                        </span>
                      )}
                      {(sess.status === 'postponed' || sess.status === 'missed') && (
                        <span className="text-xs text-[#8D7F99] px-2">
                          تم إعادة توزيعها
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteSession(sess.id)}
                        aria-label={`حذف ${sess.title}`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#A8536B] hover:bg-[#FDEFF3] dark:hover:bg-[#3A212C]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Manual Session Adder */}
        <form
          onSubmit={handleAddManual}
          className="lg:col-span-4 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-5 space-y-3.5"
        >
          <h3 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
            إضافة جلسة يدويًا
          </h3>

          <div>
            <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1">نوع الجلسة</label>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value as StudySessionType)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            >
              <option value="focused">مذاكرة مركزة (45–50 د)</option>
              <option value="break">راحة (10–15 د)</option>
              <option value="post_lesson_review">مراجعة بعد الحصة</option>
              <option value="practice">حل أسئلة</option>
              <option value="mistakes_review">مراجعة أخطاء</option>
              <option value="light_study">مذاكرة خفيفة</option>
              <option value="weekly_review">مراجعة أسبوعية</option>
            </select>
          </div>

          {newType !== 'break' && (
            <div>
              <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1">المادة</label>
              <select
                value={newSubjectId}
                onChange={(e) => setNewSubjectId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
              >
                {state.subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1">عنوان الجلسة</label>
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="اختياري — مثال: حل 20 سؤال كيرشوف"
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1">من</label>
              <input
                type="time"
                value={newStart}
                onChange={(e) => setNewStart(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1">إلى</label>
              <input
                type="time"
                value={newEnd}
                onChange={(e) => setNewEnd(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            className="w-full py-2.5 px-4 rounded-xl bg-[#9D5C8A] hover:bg-[#8A4D78] text-white text-sm font-medium min-h-[44px] flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            <span>إضافة للخطة</span>
          </button>
        </form>
      </div>
    </div>
  );
};
