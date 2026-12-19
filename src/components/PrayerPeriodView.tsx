import React, { useMemo, useState } from 'react';
import { Calendar, Edit3, Heart, Lock, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { CycleLog, DayPrayers, PrayerName, PrayerStatus, PrivateDataState } from '../types/yoyo';
import { addDaysToKey, formatShortArabicDate, getTodayKey } from '../utils/timeUtils';

interface PrayerPeriodViewProps {
  prayerLogs: Record<string, DayPrayers>;
  privateData: PrivateDataState;
  privateUnlocked: boolean;
  onUnlockWithPin: (pin: string) => Promise<boolean>;
  onUpdateDayPrayers: (date: string, prayers: DayPrayers) => void;
  onTogglePeriodMode: (active: boolean) => void;
  onUpdateCycles: (cycles: CycleLog[]) => void;
}

const PRAYERS: Array<{ key: PrayerName; label: string }> = [
  { key: 'fajr', label: 'الفجر' },
  { key: 'dhuhr', label: 'الظهر' },
  { key: 'asr', label: 'العصر' },
  { key: 'maghrib', label: 'المغرب' },
  { key: 'isha', label: 'العشاء' },
];

const STATUS_OPTIONS: Array<{ value: PrayerStatus; label: string }> = [
  { value: 'done', label: 'تمت' },
  { value: 'qada', label: 'قضاء' },
  { value: 'missed', label: 'لم تتم' },
  { value: 'excused', label: 'عذر شرعي' },
];

export const PrayerPeriodView: React.FC<PrayerPeriodViewProps> = ({
  prayerLogs,
  privateData,
  privateUnlocked,
  onUnlockWithPin,
  onUpdateDayPrayers,
  onTogglePeriodMode,
  onUpdateCycles,
}) => {
  const today = getTodayKey();
  const [selectedDate, setSelectedDate] = useState(today);
  const [pinAttempt, setPinAttempt] = useState('');
  const [pinError, setPinError] = useState('');

  // Cycle form
  const [editingCycleId, setEditingCycleId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState('');
  const [notes, setNotes] = useState('');

  const currentDayLog: DayPrayers = prayerLogs[selectedDate] || {
    date: selectedDate,
    fajr: 'pending',
    dhuhr: 'pending',
    asr: 'pending',
    maghrib: 'pending',
    isha: 'pending',
  };

  const setPrayerStatus = (name: PrayerName, status: PrayerStatus) => {
    onUpdateDayPrayers(selectedDate, {
      ...currentDayLog,
      [name]: status,
    });
  };

  // Non-medical personal estimate based on >= 2 logged cycles
  const estimatedNextCycle = useMemo(() => {
    const sorted = [...privateData.cycles].sort((a, b) => a.startDate.localeCompare(b.startDate));
    if (sorted.length < 2) return null;
    let totalGap = 0;
    let gaps = 0;
    for (let i = 1; i < sorted.length; i++) {
      const prevMs = new Date(`${sorted[i - 1].startDate}T00:00:00`).getTime();
      const currMs = new Date(`${sorted[i].startDate}T00:00:00`).getTime();
      const diffDays = Math.round((currMs - prevMs) / (1000 * 60 * 60 * 24));
      if (diffDays >= 18 && diffDays <= 45) {
        totalGap += diffDays;
        gaps++;
      }
    }
    if (gaps === 0) return null;
    const avgCycle = Math.round(totalGap / gaps);
    const lastStart = sorted[sorted.length - 1].startDate;
    return {
      estimatedDate: addDaysToKey(lastStart, avgCycle),
      avgDays: avgCycle,
    };
  }, [privateData.cycles]);

  const handlePinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await onUnlockWithPin(pinAttempt);
    if (!ok) {
      setPinError('الرمز غير صحيح، حاولي مرة تانية.');
    } else {
      setPinError('');
      setPinAttempt('');
    }
  };

  const handleSaveCycle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startDate) return;
    if (editingCycleId) {
      onUpdateCycles(
        privateData.cycles.map((c) =>
          c.id === editingCycleId
            ? { ...c, startDate, endDate: endDate || undefined, notes: notes.trim() || undefined }
            : c
        )
      );
      setEditingCycleId(null);
    } else {
      onUpdateCycles([
        {
          id: `cycle-${Date.now()}`,
          startDate,
          endDate: endDate || undefined,
          notes: notes.trim() || undefined,
        },
        ...privateData.cycles,
      ]);
    }
    setEndDate('');
    setNotes('');
  };

  const handleEditCycle = (c: CycleLog) => {
    setEditingCycleId(c.id);
    setStartDate(c.startDate);
    setEndDate(c.endDate || '');
    setNotes(c.notes || '');
  };

  return (
    <div className="space-y-6">
      {/* Period Mode Calm Banner & Toggle */}
      <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1 max-w-xl">
          <div className="flex items-center gap-2">
            <Heart className="w-5 h-5 text-[#9D5C8A] dark:text-[#E5B2D6]" />
            <h2 className="font-display font-bold text-lg text-[#2A2133] dark:text-[#F4EFF8]">
              وضع الراحة والعذر (Period Mode)
            </h2>
          </div>
          <p className="text-xs sm:text-sm text-[#5A4D66] dark:text-[#CFC4DC] leading-relaxed">
            عند تفعيله: يتم إخفاء خانات متابعة الصلاة مؤقتًا ولا تُحسب كصلوات فائتة، ويخفف التطبيق خطة المذاكرة ويزوّد فترات الراحة ويوقف أي تنبيهات مزعجة.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onTogglePeriodMode(!privateData.periodModeActive)}
          className={`px-5 py-3 rounded-2xl text-sm font-medium min-h-[44px] transition-colors whitespace-nowrap shrink-0 ${
            privateData.periodModeActive
              ? 'bg-[#9D5C8A] text-white'
              : 'border border-[#DFD2E8] dark:border-[#3E3352] text-[#4C3F58] dark:text-[#DFD4EC] hover:bg-[#FAF7FB] dark:hover:bg-[#272034]'
          }`}
        >
          {privateData.periodModeActive ? 'إيقاف وضع الراحة' : 'تفعيل وضع الراحة ♡'}
        </button>
      </section>

      {/* Prayer Tracking Section (Hidden gracefully during Period Mode) */}
      {privateData.periodModeActive ? (
        <section className="rounded-3xl border border-[#EBD8E5] dark:border-[#492D40] bg-[#FDF7FA] dark:bg-[#261923] p-6 space-y-3">
          <h3 className="font-display font-bold text-base text-[#7E3F60] dark:text-[#F0B4CF]">
            خانات متابعة الصلاة مخفية حاليًا لراحتكِ ♡
          </h3>
          <p className="text-sm text-[#5A4D66] dark:text-[#CFC4DC] leading-relaxed">
            الأيام دي مش بتتحسب كصلوات فائتة في إحصائياتكِ. خدي وقتكِ في الهدوء: مشروب دافئ، راحة من المذاكرة الثقيلة، ونوم كافي.
          </p>
        </section>
      ) : (
        <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display font-bold text-lg text-[#2A2133] dark:text-[#F4EFF8]">
                الصلوات الخمس
              </h3>
              <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">
                متابعة هادية بدون أي ضغط ليوم {formatShortArabicDate(selectedDate)}
              </p>
            </div>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs tabular-nums"
            />
          </div>

          <div className="divide-y divide-[#F2ECF6] dark:divide-[#2D243B]">
            {PRAYERS.map((p) => {
              const current = currentDayLog[p.key];
              return (
                <div
                  key={p.key}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-3"
                >
                  <span className="font-display font-semibold text-base text-[#2A2133] dark:text-[#F4EFF8]">
                    {p.label}
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {STATUS_OPTIONS.map((opt) => {
                      const active = current === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => setPrayerStatus(p.key, opt.value)}
                          className={`px-3.5 py-2 rounded-xl text-xs font-medium min-h-[38px] border transition-colors ${
                            active
                              ? opt.value === 'done'
                                ? 'bg-[#5D8A6B] border-[#5D8A6B] text-white'
                                : opt.value === 'qada'
                                ? 'bg-[#9D5C8A] border-[#9D5C8A] text-white'
                                : opt.value === 'excused'
                                ? 'bg-[#C27494] border-[#C27494] text-white'
                                : 'bg-[#6E5E7C] border-[#6E5E7C] text-white'
                              : 'border-[#EAE2F0] dark:border-[#342B44] text-[#5A4D66] dark:text-[#CFC4DC]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Private Cycle Tracker (Protected by optional PIN & strictly local) */}
      <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#9D5C8A] dark:text-[#E5B2D6]" />
            <h3 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
              السجل الخاص المحفوظ محليًا فقط
            </h3>
          </div>
          <span className="text-xs text-[#736480] dark:text-[#B4A6C2]">
            لا يُرسل لأي خدمة خارجية
          </span>
        </div>

        {!privateUnlocked ? (
          <form onSubmit={handlePinSubmit} className="max-w-sm space-y-3 py-4">
            <div className="flex items-center gap-2 text-sm text-[#5A4D66] dark:text-[#CFC4DC]">
              <Lock className="w-4 h-4" />
              <span>أدخلي رمز الخصوصية لفتح السجل الخاص</span>
            </div>
            <div className="flex gap-2">
              <input
                type="password"
                value={pinAttempt}
                onChange={(e) => setPinAttempt(e.target.value)}
                placeholder="رمز PIN..."
                className="flex-1 px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
              />
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-[#9D5C8A] text-white text-xs font-medium min-h-[42px]"
              >
                فتح
              </button>
            </div>
            {pinError && <p className="text-xs text-[#B45339]">{pinError}</p>}
          </form>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form onSubmit={handleSaveCycle} className="lg:col-span-5 space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
                    تاريخ البداية
                  </label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
                    تاريخ النهاية (اختياري)
                  </label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs tabular-nums"
                  />
                </div>
              </div>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="ملاحظات خاصة لكِ..."
                className="w-full px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#9D5C8A] text-white text-xs font-medium min-h-[42px] flex items-center justify-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                <span>{editingCycleId ? 'تحديث السجل' : 'حفظ في السجل الخاص'}</span>
              </button>
            </form>

            <div className="lg:col-span-7 space-y-3">
              {estimatedNextCycle && (
                <div className="p-3.5 rounded-2xl bg-[#FAF7FB] dark:bg-[#251F31] border border-[#EAE2F0] dark:border-[#342B44] flex items-start gap-2.5">
                  <Calendar className="w-4 h-4 text-[#9D5C8A] shrink-0 mt-0.5" />
                  <div className="text-xs space-y-0.5">
                    <p className="font-semibold text-[#2A2133] dark:text-[#F4EFF8]">
                      تقدير تقريبي للموعد القادم: {formatShortArabicDate(estimatedNextCycle.estimatedDate)} (متوسط {estimatedNextCycle.avgDays} يوم)
                    </p>
                    <p className="text-[#736480] dark:text-[#B4A6C2]">
                      هذا تقدير حسابي شخصي من سجلّكِ فقط وليس تشخيصًا طبيًا أو موعدًا مؤكدًا.
                    </p>
                  </div>
                </div>
              )}

              {privateData.cycles.length === 0 ? (
                <p className="text-xs text-[#8C7B9B] py-4">
                  لا توجد بيانات مسجلة بعد. عند تسجيل دورتين أو أكثر سيظهر تقدير تقريبي اختياري.
                </p>
              ) : (
                <div className="divide-y divide-[#F2ECF6] dark:divide-[#2D243B]">
                  {privateData.cycles.map((c) => (
                    <div key={c.id} className="py-2.5 flex items-center justify-between gap-3">
                      <div className="text-xs space-y-0.5">
                        <p className="font-semibold text-[#2A2133] dark:text-[#F4EFF8] tabular-nums">
                          البداية: {c.startDate} {c.endDate ? `· النهاية: ${c.endDate}` : '· مستمرة حاليًا'}
                        </p>
                        {c.notes && <p className="text-[#736480] dark:text-[#B4A6C2]">{c.notes}</p>}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleEditCycle(c)}
                          aria-label="تعديل السجل"
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#736480]"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateCycles(privateData.cycles.filter((x) => x.id !== c.id))
                          }
                          aria-label="حذف السجل"
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#A8536B]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
