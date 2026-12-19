import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import { ActivityType, LessonItem, Subject } from '../types/yoyo';
import {
  activityTypeLabel,
  ARABIC_DAYS,
  detectLessonConflicts,
  EGYPT_WEEK_ORDER,
  formatDurationArabic,
  formatTime12Arabic,
  getDurationMinutes,
  timeToMinutes,
} from '../utils/timeUtils';

interface WeeklyScheduleViewProps {
  lessons: LessonItem[];
  subjects: Subject[];
  onAddLesson: (lesson: Omit<LessonItem, 'id'>) => void;
  onUpdateLesson: (lesson: LessonItem) => void;
  onDeleteLesson: (id: string) => void;
  onRestoreDefaults: () => void;
}

export const WeeklyScheduleView: React.FC<WeeklyScheduleViewProps> = ({
  lessons,
  subjects,
  onAddLesson,
  onUpdateLesson,
  onDeleteLesson,
  onRestoreDefaults,
}) => {
  const todayDow = new Date().getDay();
  const [viewMode, setViewMode] = useState<'week' | 'day'>('week');
  const [selectedDay, setSelectedDay] = useState<number>(todayDow);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<ActivityType | 'all'>('all');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<LessonItem | null>(null);
  const [formTitle, setFormTitle] = useState('');
  const [formSubjectId, setFormSubjectId] = useState(subjects[0]?.id || 'bio');
  const [formDay, setFormDay] = useState<number>(todayDow);
  const [formStart, setFormStart] = useState('15:00');
  const [formEnd, setFormEnd] = useState('17:00');
  const [formType, setFormType] = useState<ActivityType>('lesson');
  const [formNotes, setFormNotes] = useState('');

  const filteredLessons = useMemo(() => {
    return lessons.filter((l) => {
      const matchesSearch =
        !searchQuery.trim() ||
        l.title.includes(searchQuery.trim()) ||
        (subjects.find((s) => s.id === l.subjectId)?.name || '').includes(searchQuery.trim());
      const matchesType = typeFilter === 'all' || l.activityType === typeFilter;
      return matchesSearch && matchesType;
    });
  }, [lessons, subjects, searchQuery, typeFilter]);

  const allConflicts = useMemo(() => {
    return EGYPT_WEEK_ORDER.flatMap((dow) =>
      detectLessonConflicts(lessons, dow).map((c) => ({
        dayName: ARABIC_DAYS[dow],
        ...c,
      }))
    );
  }, [lessons]);

  const openAddModal = (day?: number) => {
    setEditingLesson(null);
    setFormTitle('');
    setFormSubjectId(subjects[0]?.id || 'bio');
    setFormDay(day ?? selectedDay);
    setFormStart('15:00');
    setFormEnd('17:00');
    setFormType('lesson');
    setFormNotes('');
    setModalOpen(true);
  };

  const openEditModal = (lesson: LessonItem) => {
    setEditingLesson(lesson);
    setFormTitle(lesson.title);
    setFormSubjectId(lesson.subjectId);
    setFormDay(lesson.dayOfWeek);
    setFormStart(lesson.startTime);
    setFormEnd(lesson.endTime);
    setFormType(lesson.activityType);
    setFormNotes(lesson.notes || '');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subjectName = subjects.find((s) => s.id === formSubjectId)?.name || 'درس';
    const title = formTitle.trim() || subjectName;
    const isAfterMidnight = timeToMinutes(formStart) < 5 * 60;

    if (editingLesson) {
      onUpdateLesson({
        ...editingLesson,
        title,
        subjectId: formSubjectId,
        dayOfWeek: formDay,
        startTime: formStart,
        endTime: formEnd,
        activityType: formType,
        isAfterMidnight,
        notes: formNotes.trim() || undefined,
      });
    } else {
      onAddLesson({
        title,
        subjectId: formSubjectId,
        dayOfWeek: formDay,
        startTime: formStart,
        endTime: formEnd,
        activityType: formType,
        isOriginal: false,
        isAfterMidnight,
        notes: formNotes.trim() || undefined,
      });
    }
    setModalOpen(false);
  };

  const daysToDisplay = viewMode === 'week' ? EGYPT_WEEK_ORDER : [selectedDay];

  return (
    <div className="space-y-5">
      {/* Toolbar: View Toggle, Search, Filter, Actions */}
      <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F4EFF8] dark:bg-[#272034]">
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium min-h-[38px] transition-colors ${
                viewMode === 'week'
                  ? 'bg-white dark:bg-[#382D4B] text-[#2A2133] dark:text-[#F4EFF8] shadow-xs'
                  : 'text-[#6E5E7C] dark:text-[#B4A6C2]'
              }`}
            >
              عرض أسبوعي
            </button>
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium min-h-[38px] transition-colors ${
                viewMode === 'day'
                  ? 'bg-white dark:bg-[#382D4B] text-[#2A2133] dark:text-[#F4EFF8] shadow-xs'
                  : 'text-[#6E5E7C] dark:text-[#B4A6C2]'
              }`}
            >
              عرض يومي
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onRestoreDefaults}
              className="px-3.5 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#3A2F4A] text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC] hover:bg-[#FAF7FB] dark:hover:bg-[#272034] min-h-[40px] flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>استعادة المواعيد الأصلية</span>
            </button>
            <button
              type="button"
              onClick={() => openAddModal()}
              className="px-4 py-2 rounded-xl bg-[#9D5C8A] hover:bg-[#8A4D78] text-white text-xs font-medium min-h-[40px] flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة درس أو نشاط</span>
            </button>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#8C7B9B] absolute right-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحثي باسم المادة..."
              className="w-full pr-10 pl-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm focus:outline-none focus:ring-2 focus:ring-[#9D5C8A]/40"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(['all', 'lesson', 'review', 'study', 'personal'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`px-3 py-2 rounded-xl text-xs font-medium min-h-[40px] border transition-colors ${
                  typeFilter === t
                    ? 'bg-[#F3E9F7] border-[#C9A6DA] text-[#7E4470] dark:bg-[#332447] dark:border-[#6C4D91] dark:text-[#E5B2D6]'
                    : 'border-[#EAE2F0] dark:border-[#342B44] text-[#6E5E7C] dark:text-[#B4A6C2]'
                }`}
              >
                {t === 'all' ? 'الكل' : activityTypeLabel(t)}
              </button>
            ))}
          </div>
        </div>

        {viewMode === 'day' && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {EGYPT_WEEK_ORDER.map((dow) => (
              <button
                key={dow}
                type="button"
                onClick={() => setSelectedDay(dow)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium min-h-[40px] transition-colors ${
                  selectedDay === dow
                    ? 'bg-[#9D5C8A] text-white'
                    : 'bg-[#FAF7FB] dark:bg-[#251F31] text-[#5A4D66] dark:text-[#CFC4DC]'
                }`}
              >
                {ARABIC_DAYS[dow]} {dow === todayDow ? '(اليوم)' : ''}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Conflict Alert Banner */}
      {allConflicts.length > 0 && (
        <div
          role="alert"
          className="rounded-2xl border border-[#E7B6A8] dark:border-[#6E3B33] bg-[#FFF5F2] dark:bg-[#2F1D1B] p-4 flex items-start gap-3"
        >
          <AlertTriangle className="w-5 h-5 text-[#B45339] dark:text-[#F09A84] shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-[#8E3C26] dark:text-[#F4B4A2]">
              تنبيه: يوجد تعارض بين مواعيد في الجدول
            </p>
            <ul className="text-xs text-[#733524] dark:text-[#E5B7AB] space-y-0.5">
              {allConflicts.map((c, idx) => (
                <li key={idx}>
                  {c.dayName}: تعارض بين &quot;{c.itemA}&quot; و &quot;{c.itemB}&quot; ({c.timeRange})
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Schedule Days Grid */}
      <div className={`grid gap-4 ${viewMode === 'week' ? 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3' : 'grid-cols-1'}`}>
        {daysToDisplay.map((dow) => {
          const isToday = dow === todayDow;
          const dayItems = filteredLessons
            .filter((l) => l.dayOfWeek === dow)
            .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

          return (
            <section
              key={dow}
              className={`rounded-3xl border p-5 flex flex-col gap-3 ${
                isToday
                  ? 'border-[#B889C8] dark:border-[#7B599E] bg-[#FDF9FF] dark:bg-[#221A2E]'
                  : 'border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826]'
              }`}
            >
              <div className="flex items-center justify-between border-b border-[#F0E8F5] dark:border-[#2E253B] pb-3">
                <div className="flex items-center gap-2">
                  <h3 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
                    {ARABIC_DAYS[dow]}
                  </h3>
                  {isToday && (
                    <span className="text-xs font-semibold text-[#9D5C8A] dark:text-[#E5B2D6]">
                      · اليوم
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => openAddModal(dow)}
                  aria-label={`إضافة في يوم ${ARABIC_DAYS[dow]}`}
                  className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl text-[#736480] dark:text-[#B4A6C2] hover:bg-[#F3E9F7] dark:hover:bg-[#2E223D]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {dayItems.length === 0 ? (
                <p className="text-xs text-[#8C7B9B] dark:text-[#9889A8] py-4">
                  لا توجد حصص مطابقة في هذا اليوم.
                </p>
              ) : (
                <div className="divide-y divide-[#F3EDF7] dark:divide-[#2D243B]">
                  {dayItems.map((lesson) => {
                    const subj = subjects.find((s) => s.id === lesson.subjectId);
                    const duration = getDurationMinutes(lesson.startTime, lesson.endTime);
                    return (
                      <div key={lesson.id} className="py-3 first:pt-1 last:pb-1 space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: subj?.color || '#9D5C8A' }}
                              />
                              <h4 className="font-semibold text-sm text-[#2A2133] dark:text-[#F4EFF8] truncate">
                                {lesson.title}
                              </h4>
                            </div>
                            <p className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums mt-0.5">
                              {formatTime12Arabic(lesson.startTime)} — {formatTime12Arabic(lesson.endTime)} · {formatDurationArabic(duration)}
                            </p>
                            <p className="text-[11px] text-[#8A7999] dark:text-[#9E8FB0] mt-0.5">
                              {activityTypeLabel(lesson.activityType)}
                              {lesson.isAfterMidnight ? ' · بعد منتصف الليل' : ''}
                              {lesson.isOriginal ? ' · موعد أساسي' : ''}
                            </p>
                            {lesson.notes && (
                              <p className="text-xs text-[#6B5A7A] dark:text-[#BFB2CD] mt-1">
                                {lesson.notes}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditModal(lesson)}
                              aria-label={`تعديل ${lesson.title}`}
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#736480] hover:bg-[#F3E9F7] dark:hover:bg-[#2E223D]"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteLesson(lesson.id)}
                              aria-label={`حذف ${lesson.title}`}
                              className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-[#A8536B] hover:bg-[#FDEFF3] dark:hover:bg-[#3A212C]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* Add / Edit Lesson Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setModalOpen(false)}
        >
          <form
            onSubmit={handleSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#1E1828] border border-[#EAE2F0] dark:border-[#342B44] p-6 space-y-4"
          >
            <h3 className="font-display font-bold text-lg text-[#2A2133] dark:text-[#F4EFF8]">
              {editingLesson ? 'تعديل الموعد' : 'إضافة درس أو نشاط جديد'}
            </h3>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
                  المادة
                </label>
                <select
                  value={formSubjectId}
                  onChange={(e) => setFormSubjectId(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
                  اسم الحصة أو النشاط
                </label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="مثال: أحياء، مراجعة فيزياء..."
                  className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
                    اليوم
                  </label>
                  <select
                    value={formDay}
                    onChange={(e) => setFormDay(Number(e.target.value))}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
                  >
                    {EGYPT_WEEK_ORDER.map((dow) => (
                      <option key={dow} value={dow}>
                        {ARABIC_DAYS[dow]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
                    نوع النشاط
                  </label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as ActivityType)}
                    className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
                  >
                    <option value="lesson">حصة درس</option>
                    <option value="review">مراجعة</option>
                    <option value="study">جلسة مذاكرة</option>
                    <option value="personal">نشاط شخصي</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
                    من الساعة
                  </label>
                  <input
                    type="time"
                    value={formStart}
                    onChange={(e) => setFormStart(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
                    إلى الساعة
                  </label>
                  <input
                    type="time"
                    value={formEnd}
                    onChange={(e) => setFormEnd(e.target.value)}
                    required
                    className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
                  ملاحظات (اختياري)
                </label>
                <input
                  type="text"
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="مثال: السنتر أو أونلاين"
                  className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] text-xs font-medium min-h-[42px]"
              >
                إلغاء
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[#9D5C8A] text-white text-xs font-medium min-h-[42px]"
              >
                حفظ الموعد
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
