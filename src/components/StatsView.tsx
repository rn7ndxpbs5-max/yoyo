import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AppState } from '../types/yoyo';
import { addDaysToKey, ARABIC_DAYS, getDayOfWeekFromKey, getTodayKey } from '../utils/timeUtils';

interface StatsViewProps {
  state: AppState;
}

export const StatsView: React.FC<StatsViewProps> = ({ state }) => {
  const today = getTodayKey();

  const metrics = useMemo(() => {
    const todaySessions = state.studySessions.filter(
      (s) => s.date === today && s.type !== 'break'
    );
    const todayCompleted = todaySessions.filter((s) => s.status === 'completed');

    const last7Keys = Array.from({ length: 7 }, (_, i) => addDaysToKey(today, -6 + i));
    const weekSessions = state.studySessions.filter(
      (s) => last7Keys.includes(s.date) && s.type !== 'break'
    );
    const weekCompleted = weekSessions.filter((s) => s.status === 'completed');

    const totalStudyMins = weekCompleted.reduce((sum, s) => sum + s.durationMinutes, 0);
    const completedHw = state.homework.filter((h) => h.status === 'done').length;

    const consistencyPct =
      weekSessions.length === 0
        ? 0
        : Math.round((weekCompleted.length / weekSessions.length) * 100);

    const dailyChartData = last7Keys.map((dateKey) => {
      const dow = getDayOfWeekFromKey(dateKey);
      const mins = state.studySessions
        .filter((s) => s.date === dateKey && s.type !== 'break' && s.status === 'completed')
        .reduce((sum, s) => sum + s.durationMinutes, 0);
      return {
        day: ARABIC_DAYS[dow],
        minutes: mins,
      };
    });

    const bestDay = dailyChartData.reduce(
      (best, cur) => (cur.minutes > best.minutes ? cur : best),
      { day: '—', minutes: 0 }
    );

    const subjectTimeData = state.subjects
      .map((subj) => {
        const loggedMins = state.studySessions
          .filter(
            (s) =>
              s.subjectId === subj.id &&
              s.status === 'completed' &&
              s.type !== 'break'
          )
          .reduce((sum, s) => sum + s.durationMinutes, 0);
        return {
          name: subj.name,
          minutes: loggedMins,
          color: subj.color,
        };
      })
      .filter((d) => d.minutes > 0);

    const subjectProgressData = state.subjects.map((subj) => {
      const done = subj.lessons.filter((l) => l.completed).length;
      const pct = subj.lessons.length ? Math.round((done / subj.lessons.length) * 100) : 0;
      return { name: subj.name, progress: pct, color: subj.color };
    });

    return {
      todayDone: todayCompleted.length,
      todayTotal: todaySessions.length,
      weekDone: weekCompleted.length,
      weekTotal: weekSessions.length,
      totalStudyMins,
      completedHw,
      consistencyPct,
      dailyChartData,
      bestDay,
      subjectTimeData,
      subjectProgressData,
    };
  }, [state.studySessions, state.homework, state.subjects, today]);

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h2 className="font-display font-bold text-lg text-[#2A2133] dark:text-[#F4EFF8]">
          إحصائياتكِ وتقدمكِ الشخصي ♡
        </h2>
        <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">
          الأرقام دي عشان تشوفي مجهودكِ وتطمني، ومش للمقارنة أو الضغط على نفسكِ أبدًا
        </p>
      </div>

      {/* Key Metrics */}
      <section className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4">
          <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">إنجاز اليوم</p>
          <p className="mt-1.5 font-display font-bold text-2xl tabular-nums">
            {metrics.todayDone}/{metrics.todayTotal}
          </p>
        </div>
        <div className="rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4">
          <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">إنجاز الأسبوع</p>
          <p className="mt-1.5 font-display font-bold text-2xl tabular-nums">
            {metrics.weekDone}/{metrics.weekTotal}
          </p>
        </div>
        <div className="rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4">
          <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">وقت المذاكرة (7 أيام)</p>
          <p className="mt-1.5 font-display font-bold text-2xl tabular-nums text-[#9D5C8A] dark:text-[#E5B2D6]">
            {metrics.totalStudyMins} د
          </p>
        </div>
        <div className="rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4">
          <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">الواجبات المكتملة</p>
          <p className="mt-1.5 font-display font-bold text-2xl tabular-nums text-[#5D8A6B] dark:text-[#8DC49E]">
            {metrics.completedHw}
          </p>
        </div>
        <div className="col-span-2 lg:col-span-1 rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4">
          <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">أفضل يوم نشاط</p>
          <p className="mt-1.5 font-display font-bold text-lg text-[#2A2133] dark:text-[#F4EFF8]">
            {metrics.bestDay.minutes > 0 ? metrics.bestDay.day : 'يُحسب مع البدء'}
          </p>
        </div>
      </section>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base">دقائق المذاكرة المنجزة (آخر 7 أيام)</h3>
            <span className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums">
              الالتزام الشخصي: {metrics.consistencyPct}%
            </span>
          </div>
          <div className="h-64 w-full" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.dailyChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(157,92,138,0.15)" />
                <XAxis dataKey="day" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="minutes" name="دقائق" fill="#9D5C8A" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="lg:col-span-5 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4">
          <h3 className="font-display font-bold text-base">توزيع الوقت حسب المواد</h3>
          {metrics.subjectTimeData.length === 0 ? (
            <div className="h-64 flex items-center justify-center text-center text-xs text-[#8C7B9B]">
              أول ما تخلصي جلسة مذاكرة أو أكثر، هيظهر هنا توزيع وقتكِ الحقيقي بين المواد ♡
            </div>
          ) : (
            <div className="h-64 w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={metrics.subjectTimeData}
                    dataKey="minutes"
                    nameKey="name"
                    innerRadius={50}
                    outerRadius={85}
                    paddingAngle={3}
                  >
                    {metrics.subjectTimeData.map((entry, idx) => (
                      <Cell key={idx} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </section>
      </div>

      {/* Subject Completion Progress */}
      <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4">
        <h3 className="font-display font-bold text-base">تقدم كل مادة في المنهج</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {metrics.subjectProgressData.map((s) => (
            <div key={s.name} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-medium">
                <span>{s.name}</span>
                <span className="tabular-nums text-[#736480] dark:text-[#B4A6C2]">{s.progress}%</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#F1EAF5] dark:bg-[#2C243A] overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${s.progress}%`, backgroundColor: s.color }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
