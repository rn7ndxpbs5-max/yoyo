import React, { useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, Plus, Sparkles, Trash2 } from 'lucide-react';
import {
  ExamItem,
  HomeworkItem,
  HomeworkPriority,
  HomeworkStatus,
  Subject,
} from '../types/yoyo';
import { getTodayKey } from '../utils/timeUtils';

interface ExamsHomeworkViewProps {
  subjects: Subject[];
  exams: ExamItem[];
  homework: HomeworkItem[];
  onAddExam: (exam: Omit<ExamItem, 'id'>) => void;
  onUpdateExam: (exam: ExamItem) => void;
  onDeleteExam: (id: string) => void;
  onCreatePreExamPlan: (exam: ExamItem) => void;
  onAddHomework: (hw: Omit<HomeworkItem, 'id' | 'createdAt'>) => void;
  onUpdateHomework: (hw: HomeworkItem) => void;
  onDeleteHomework: (id: string) => void;
}

export const ExamsHomeworkView: React.FC<ExamsHomeworkViewProps> = ({
  subjects,
  exams,
  homework,
  onAddExam,
  onUpdateExam,
  onDeleteExam,
  onCreatePreExamPlan,
  onAddHomework,
  onUpdateHomework,
  onDeleteHomework,
}) => {
  const [tab, setTab] = useState<'exams' | 'homework'>('exams');
  const today = getTodayKey();

  // Exam form
  const [examTitle, setExamTitle] = useState('');
  const [examSubjectId, setExamSubjectId] = useState(subjects[0]?.id || 'bio');
  const [examDate, setExamDate] = useState(`${today}T09:00`);
  const [examSyllabus, setExamSyllabus] = useState('');
  const [examReadiness, setExamReadiness] = useState(3);

  // Homework form
  const [hwTitle, setHwTitle] = useState('');
  const [hwSubjectId, setHwSubjectId] = useState(subjects[0]?.id || 'bio');
  const [hwDueDate, setHwDueDate] = useState(today);
  const [hwPriority, setHwPriority] = useState<HomeworkPriority>('medium');
  const [hwNotes, setHwNotes] = useState('');

  const handleAddExamSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examTitle.trim()) return;
    onAddExam({
      title: examTitle.trim(),
      subjectId: examSubjectId,
      dateTime: examDate,
      syllabus: examSyllabus.trim(),
      readiness: examReadiness,
    });
    setExamTitle('');
    setExamSyllabus('');
  };

  const handleAddHwSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hwTitle.trim()) return;
    onAddHomework({
      title: hwTitle.trim(),
      subjectId: hwSubjectId,
      dueDate: hwDueDate,
      priority: hwPriority,
      status: 'todo',
      notes: hwNotes.trim() || undefined,
    });
    setHwTitle('');
    setHwNotes('');
  };

  const subjectsNeedingAttention = useMemo(() => {
    return subjects.filter((s) => {
      const relatedExams = exams.filter((e) => e.subjectId === s.id);
      const lowExamGrade = relatedExams.some(
        (e) => e.grade !== undefined && e.maxGrade && e.grade / e.maxGrade < 0.75
      );
      return s.understandingLevel <= 3 || lowExamGrade || s.mistakes.filter((m) => !m.reviewed).length >= 2;
    });
  }, [subjects, exams]);

  const getDaysLeft = (dateTime: string) => {
    const target = new Date(dateTime).getTime();
    const now = new Date(`${today}T00:00:00`).getTime();
    return Math.ceil((target - now) / (1000 * 60 * 60 * 24));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFE8F4] dark:bg-[#251E30] w-fit">
        <button
          type="button"
          onClick={() => setTab('exams')}
          className={`px-4 py-2 rounded-lg text-xs font-medium min-h-[40px] transition-colors ${
            tab === 'exams'
              ? 'bg-white dark:bg-[#382D4B] text-[#2A2133] dark:text-[#F4EFF8] shadow-xs'
              : 'text-[#6E5E7C] dark:text-[#B4A6C2]'
          }`}
        >
          مركز الامتحانات ({exams.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('homework')}
          className={`px-4 py-2 rounded-lg text-xs font-medium min-h-[40px] transition-colors ${
            tab === 'homework'
              ? 'bg-white dark:bg-[#382D4B] text-[#2A2133] dark:text-[#F4EFF8] shadow-xs'
              : 'text-[#6E5E7C] dark:text-[#B4A6C2]'
          }`}
        >
          مدير الواجبات ({homework.filter((h) => h.status !== 'done').length})
        </button>
      </div>

      {tab === 'exams' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            {subjectsNeedingAttention.length > 0 && (
              <div className="rounded-2xl border border-[#E7D8F0] dark:border-[#3D3150] bg-[#FAF5FD] dark:bg-[#241B30] p-4 space-y-1">
                <p className="text-xs font-semibold text-[#7E4470] dark:text-[#E5B2D6]">
                  مواد تستاهل اهتمام لطيف الفترة دي
                </p>
                <p className="text-xs text-[#5A4D66] dark:text-[#CFC4DC]">
                  {subjectsNeedingAttention.map((s) => s.name).join(' · ')} — مراجعات قصيرة ومنتظمة هترفع ثقتكِ فيها جدًا ♡
                </p>
              </div>
            )}

            {exams.length === 0 ? (
              <div className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-8 text-center">
                <p className="text-sm text-[#736480] dark:text-[#B4A6C2]">
                  مفيش امتحانات مضافة حاليًا. أضيفي أي امتحان أو اختبار جاي عشان نحضرله براحة وبهدوء.
                </p>
              </div>
            ) : (
              exams
                .slice()
                .sort((a, b) => a.dateTime.localeCompare(b.dateTime))
                .map((exam) => {
                  const subj = subjects.find((s) => s.id === exam.subjectId);
                  const daysLeft = getDaysLeft(exam.dateTime);
                  return (
                    <div
                      key={exam.id}
                      className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-5 space-y-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: subj?.color || '#9D5C8A' }}
                            />
                            <h3 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
                              {exam.title}
                            </h3>
                          </div>
                          <p className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums">
                            {subj?.name} · {exam.dateTime.replace('T', ' الساعة ')}
                          </p>
                          {exam.syllabus && (
                            <p className="text-xs text-[#5A4D66] dark:text-[#CFC4DC]">
                              المنهج: {exam.syllabus}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold tabular-nums text-[#9D5C8A] dark:text-[#E5B2D6]">
                            {daysLeft > 0
                              ? `فاضل ${daysLeft} يوم`
                              : daysLeft === 0
                              ? 'اليوم'
                              : 'انتهى'}
                          </span>
                          <button
                            type="button"
                            onClick={() => onDeleteExam(exam.id)}
                            aria-label={`حذف ${exam.title}`}
                            className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#A8536B]"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#F2ECF6] dark:border-[#2D243B]">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-[#736480] dark:text-[#B4A6C2]">الاستعداد:</span>
                          {[1, 2, 3, 4, 5].map((r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => onUpdateExam({ ...exam, readiness: r })}
                              className={`w-7 h-7 rounded-lg text-xs font-semibold tabular-nums border ${
                                exam.readiness === r
                                  ? 'bg-[#9D5C8A] border-[#9D5C8A] text-white'
                                  : 'border-[#EAE2F0] dark:border-[#342B44]'
                              }`}
                            >
                              {r}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            placeholder="الدرجة"
                            value={exam.grade ?? ''}
                            onChange={(e) =>
                              onUpdateExam({
                                ...exam,
                                grade: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            className="w-20 px-2.5 py-1.5 rounded-lg border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs tabular-nums"
                          />
                          <span className="text-xs text-[#736480]">/</span>
                          <input
                            type="number"
                            placeholder="النهائية"
                            value={exam.maxGrade ?? ''}
                            onChange={(e) =>
                              onUpdateExam({
                                ...exam,
                                maxGrade: e.target.value === '' ? undefined : Number(e.target.value),
                              })
                            }
                            className="w-20 px-2.5 py-1.5 rounded-lg border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => onCreatePreExamPlan(exam)}
                            className="px-3 py-1.5 rounded-xl bg-[#F3E9F7] dark:bg-[#2E223D] text-[#7E4470] dark:text-[#E5B2D6] text-xs font-medium flex items-center gap-1 whitespace-nowrap"
                          >
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>خطة مراجعة</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
            )}
          </div>

          <form
            onSubmit={handleAddExamSubmit}
            className="lg:col-span-4 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-5 space-y-3.5"
          >
            <h3 className="font-display font-bold text-base flex items-center gap-2">
              <CalendarClock className="w-4 h-4 text-[#9D5C8A]" />
              <span>إضافة امتحان</span>
            </h3>
            <select
              value={examSubjectId}
              onChange={(e) => setExamSubjectId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={examTitle}
              onChange={(e) => setExamTitle(e.target.value)}
              placeholder="عنوان الامتحان (مثال: شامل الفصل الأول)"
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            />
            <input
              type="datetime-local"
              value={examDate}
              onChange={(e) => setExamDate(e.target.value)}
              required
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm tabular-nums"
            />
            <textarea
              rows={2}
              value={examSyllabus}
              onChange={(e) => setExamSyllabus(e.target.value)}
              placeholder="المنهج المطلوب للامتحان..."
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            />
            <div>
              <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
                مستوى الاستعداد ({examReadiness}/5)
              </label>
              <input
                type="range"
                min={1}
                max={5}
                value={examReadiness}
                onChange={(e) => setExamReadiness(Number(e.target.value))}
                className="w-full accent-[#9D5C8A]"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#9D5C8A] text-white text-sm font-medium min-h-[44px]"
            >
              حفظ الامتحان
            </button>
          </form>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-3">
            {homework.length === 0 ? (
              <div className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-8 text-center">
                <p className="text-sm text-[#736480] dark:text-[#B4A6C2]">
                  مفيش واجبات مسجلة دلوقتي — أول ما تاخدي واجب جديد ضيفيه هنا وهيترتب مع خطتكِ.
                </p>
              </div>
            ) : (
              homework.map((hw) => {
                const subj = subjects.find((s) => s.id === hw.subjectId);
                return (
                  <div
                    key={hw.id}
                    className="rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: subj?.color || '#9D5C8A' }}
                        />
                        <h4
                          className={`font-semibold text-sm ${
                            hw.status === 'done'
                              ? 'line-through text-[#8D7F99]'
                              : 'text-[#2A2133] dark:text-[#F4EFF8]'
                          }`}
                        >
                          {hw.title}
                        </h4>
                      </div>
                      <p className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums">
                        {subj?.name} · التسليم: {hw.dueDate} · أولوية{' '}
                        {hw.priority === 'high' ? 'عالية' : hw.priority === 'medium' ? 'متوسطة' : 'هادئة'}
                      </p>
                      {hw.notes && <p className="text-xs text-[#5A4D66] dark:text-[#CFC4DC]">{hw.notes}</p>}
                    </div>

                    <div className="flex items-center gap-2">
                      <select
                        value={hw.status}
                        onChange={(e) =>
                          onUpdateHomework({ ...hw, status: e.target.value as HomeworkStatus })
                        }
                        className="px-3 py-1.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs"
                      >
                        <option value="todo">لم يبدأ</option>
                        <option value="in_progress">جاري التنفيذ</option>
                        <option value="done">مكتمل ♡</option>
                      </select>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateHomework({
                            ...hw,
                            status: hw.status === 'done' ? 'todo' : 'done',
                          })
                        }
                        aria-label="تبديل حالة الإنجاز"
                        className={`min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl ${
                          hw.status === 'done'
                            ? 'bg-[#EBF5F0] text-[#5D8A6B]'
                            : 'bg-[#FAF7FB] dark:bg-[#251F31] text-[#736480]'
                        }`}
                      >
                        <CheckCircle2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteHomework(hw.id)}
                        aria-label={`حذف ${hw.title}`}
                        className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#A8536B]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={handleAddHwSubmit}
            className="lg:col-span-4 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-5 space-y-3.5"
          >
            <h3 className="font-display font-bold text-base flex items-center gap-2">
              <Plus className="w-4 h-4 text-[#9D5C8A]" />
              <span>إضافة واجب</span>
            </h3>
            <select
              value={hwSubjectId}
              onChange={(e) => setHwSubjectId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            >
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={hwTitle}
              onChange={(e) => setHwTitle(e.target.value)}
              placeholder="الواجب المطلوب..."
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                value={hwDueDate}
                onChange={(e) => setHwDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs tabular-nums"
              />
              <select
                value={hwPriority}
                onChange={(e) => setHwPriority(e.target.value as HomeworkPriority)}
                className="w-full px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs"
              >
                <option value="high">أولوية عالية</option>
                <option value="medium">أولوية متوسطة</option>
                <option value="low">أولوية هادئة</option>
              </select>
            </div>
            <input
              type="text"
              value={hwNotes}
              onChange={(e) => setHwNotes(e.target.value)}
              placeholder="ملاحظات (صفحات، كتاب...)"
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#9D5C8A] text-white text-sm font-medium min-h-[44px]"
            >
              إضافة الواجب
            </button>
          </form>
        </div>
      )}
    </div>
  );
};
