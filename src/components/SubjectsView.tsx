import React, { useState } from 'react';
import { BookPlus, Check, Plus, RotateCw, Trash2 } from 'lucide-react';
import { HomeworkItem, Subject } from '../types/yoyo';

interface SubjectsViewProps {
  subjects: Subject[];
  homework: HomeworkItem[];
  onUpdateSubject: (subject: Subject) => void;
  onAddSubject: (name: string) => void;
  onCreateMistakeReviewSession: (subject: Subject) => void;
}

export const SubjectsView: React.FC<SubjectsViewProps> = ({
  subjects,
  homework,
  onUpdateSubject,
  onAddSubject,
  onCreateMistakeReviewSession,
}) => {
  const [selectedId, setSelectedId] = useState(subjects[0]?.id || 'bio');
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newLessonTitle, setNewLessonTitle] = useState('');
  const [newMistakeTopic, setNewMistakeTopic] = useState('');
  const [newMistakeNote, setNewMistakeNote] = useState('');

  const activeSubject = subjects.find((s) => s.id === selectedId) || subjects[0];

  const handleAddSubjectSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName.trim()) return;
    onAddSubject(newSubjectName.trim());
    setNewSubjectName('');
  };

  if (!activeSubject) return null;

  const doneCount = activeSubject.lessons.filter((l) => l.completed).length;
  const completionPct =
    activeSubject.lessons.length === 0
      ? 0
      : Math.round((doneCount / activeSubject.lessons.length) * 100);
  const subjectHomework = homework.filter((h) => h.subjectId === activeSubject.id);

  const toggleLesson = (lessonId: string) => {
    onUpdateSubject({
      ...activeSubject,
      lessons: activeSubject.lessons.map((l) =>
        l.id === lessonId ? { ...l, completed: !l.completed } : l
      ),
    });
  };

  const addLessonItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLessonTitle.trim()) return;
    onUpdateSubject({
      ...activeSubject,
      lessons: [
        ...activeSubject.lessons,
        { id: `sub-les-${Date.now()}`, title: newLessonTitle.trim(), completed: false },
      ],
    });
    setNewLessonTitle('');
  };

  const addMistake = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMistakeTopic.trim()) return;
    onUpdateSubject({
      ...activeSubject,
      mistakes: [
        {
          id: `mis-${Date.now()}`,
          topic: newMistakeTopic.trim(),
          note: newMistakeNote.trim(),
          createdAt: new Date().toISOString(),
          reviewed: false,
        },
        ...activeSubject.mistakes,
      ],
    });
    setNewMistakeTopic('');
    setNewMistakeNote('');
  };

  return (
    <div className="space-y-6">
      {/* Subjects Selector Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {subjects.map((subj) => {
            const done = subj.lessons.filter((l) => l.completed).length;
            const pct = subj.lessons.length ? Math.round((done / subj.lessons.length) * 100) : 0;
            const isActive = subj.id === activeSubject.id;
            return (
              <button
                key={subj.id}
                type="button"
                onClick={() => setSelectedId(subj.id)}
                className={`px-4 py-2.5 rounded-2xl border text-sm font-medium min-h-[44px] flex items-center gap-2 transition-colors ${
                  isActive
                    ? 'bg-[#9D5C8A] border-[#9D5C8A] text-white'
                    : 'bg-white dark:bg-[#1D1826] border-[#EAE2F0] dark:border-[#342B44] text-[#352940] dark:text-[#EFE8F6]'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: isActive ? '#FFFFFF' : subj.color }}
                />
                <span>{subj.name}</span>
                <span className="text-xs opacity-80 tabular-nums">{pct}%</span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleAddSubjectSubmit} className="flex items-center gap-2">
          <input
            type="text"
            value={newSubjectName}
            onChange={(e) => setNewSubjectName(e.target.value)}
            placeholder="مادة جديدة..."
            className="px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] text-xs min-h-[40px]"
          />
          <button
            type="submit"
            className="px-3 py-2 rounded-xl bg-[#F3E9F7] dark:bg-[#2E223D] text-[#7E4470] dark:text-[#E5B2D6] text-xs font-medium min-h-[40px] flex items-center gap-1"
          >
            <BookPlus className="w-3.5 h-3.5" />
            <span>إضافة</span>
          </button>
        </form>
      </div>

      {/* Selected Subject Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Understanding & Completion */}
          <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-xl text-[#2A2133] dark:text-[#F4EFF8]">
                  {activeSubject.name}
                </h2>
                <p className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums">
                  نسبة الإنجاز {completionPct}% · تم مذاكرة {doneCount} من {activeSubject.lessons.length} دروس
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-xs text-[#736480] dark:text-[#B4A6C2] ml-1">مستوى الفهم:</span>
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => onUpdateSubject({ ...activeSubject, understandingLevel: lvl })}
                    className={`w-8 h-8 rounded-lg text-xs font-semibold tabular-nums border ${
                      activeSubject.understandingLevel === lvl
                        ? 'bg-[#9D5C8A] border-[#9D5C8A] text-white'
                        : 'border-[#EAE2F0] dark:border-[#342B44] text-[#6E5E7C] dark:text-[#B4A6C2]'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div className="w-full h-2 rounded-full bg-[#F1EAF5] dark:bg-[#2C243A] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${completionPct}%`, backgroundColor: activeSubject.color }}
              />
            </div>

            {/* Lessons Studied vs Remaining */}
            <div className="pt-2 space-y-2">
              <h3 className="text-sm font-semibold text-[#2A2133] dark:text-[#F4EFF8]">
                دروس المادة (المنتهية والمتبقية)
              </h3>
              <div className="divide-y divide-[#F2ECF6] dark:divide-[#2D243B]">
                {activeSubject.lessons.map((lesson) => (
                  <div key={lesson.id} className="py-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => toggleLesson(lesson.id)}
                      className="flex items-center gap-2.5 text-right flex-1 min-h-[38px]"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          lesson.completed
                            ? 'bg-[#5D8A6B] border-[#5D8A6B] text-white'
                            : 'border-[#D1C3DC] dark:border-[#4B3F5E]'
                        }`}
                      >
                        {lesson.completed && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span
                        className={`text-sm ${
                          lesson.completed
                            ? 'line-through text-[#8D7F99] dark:text-[#7F728F]'
                            : 'text-[#2A2133] dark:text-[#F4EFF8]'
                        }`}
                      >
                        {lesson.title}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateSubject({
                          ...activeSubject,
                          lessons: activeSubject.lessons.filter((l) => l.id !== lesson.id),
                        })
                      }
                      aria-label={`حذف ${lesson.title}`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#A8536B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <form onSubmit={addLessonItem} className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={newLessonTitle}
                  onChange={(e) => setNewLessonTitle(e.target.value)}
                  placeholder="أضيفي درسًا أو وحدة جديدة..."
                  className="flex-1 px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-[#9D5C8A] text-white text-xs font-medium min-h-[40px] flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة</span>
                </button>
              </form>
            </div>
          </section>

          {/* Notes & Linked Homework */}
          <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4">
            <h3 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
              ملاحظات المادة والواجبات المرتبطة
            </h3>
            <textarea
              rows={3}
              value={activeSubject.notes}
              onChange={(e) => onUpdateSubject({ ...activeSubject, notes: e.target.value })}
              placeholder="اكتبي ملاحظاتكِ المهمة في المادة دي..."
              className="w-full p-3 rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            />
            <div className="pt-2 border-t border-[#F0E9F5] dark:border-[#2E253B]">
              <p className="text-xs font-medium text-[#736480] dark:text-[#B4A6C2] mb-2">
                واجبات {activeSubject.name} ({subjectHomework.length})
              </p>
              {subjectHomework.length === 0 ? (
                <p className="text-xs text-[#8C7B9B]">مفيش واجبات مسجلة للمادة دي حاليًا.</p>
              ) : (
                <ul className="space-y-1.5 text-sm">
                  {subjectHomework.map((hw) => (
                    <li key={hw.id} className="flex items-center justify-between text-xs py-1">
                      <span className={hw.status === 'done' ? 'line-through text-[#8D7F99]' : ''}>
                        {hw.title}
                      </span>
                      <span className="text-[#736480] tabular-nums">{hw.dueDate}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>

        {/* Recurring Mistakes Log */}
        <section className="lg:col-span-5 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
                الأخطاء المتكررة
              </h3>
              <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">
                سجلي النقاط اللي بتغلطي فيها عشان نراجعها قبل الامتحان
              </p>
            </div>
            <button
              type="button"
              onClick={() => onCreateMistakeReviewSession(activeSubject)}
              className="px-3 py-2 rounded-xl bg-[#F3E9F7] dark:bg-[#2E223D] text-[#7E4470] dark:text-[#E5B2D6] text-xs font-medium flex items-center gap-1 whitespace-nowrap shrink-0"
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>جلسة مراجعة</span>
            </button>
          </div>

          <form onSubmit={addMistake} className="space-y-2.5">
            <input
              type="text"
              value={newMistakeTopic}
              onChange={(e) => setNewMistakeTopic(e.target.value)}
              placeholder="الجزئية أو نوع السؤال..."
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            />
            <input
              type="text"
              value={newMistakeNote}
              onChange={(e) => setNewMistakeNote(e.target.value)}
              placeholder="التصحيح أو القاعدة الصح..."
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#2A2133] dark:bg-[#F3E9F7] text-white dark:text-[#2A2133] text-xs font-medium min-h-[42px]"
            >
              إضافة لسجل الأخطاء
            </button>
          </form>

          <div className="divide-y divide-[#F2ECF6] dark:divide-[#2D243B]">
            {activeSubject.mistakes.length === 0 ? (
              <p className="text-xs text-[#8C7B9B] py-4 text-center">
                لسه مفيش أخطاء مسجلة في {activeSubject.name} ♡
              </p>
            ) : (
              activeSubject.mistakes.map((m) => (
                <div key={m.id} className="py-3 flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSubject({
                        ...activeSubject,
                        mistakes: activeSubject.mistakes.map((x) =>
                          x.id === m.id ? { ...x, reviewed: !x.reviewed } : x
                        ),
                      })
                    }
                    className="text-right flex-1"
                  >
                    <p
                      className={`text-sm font-medium ${
                        m.reviewed ? 'line-through text-[#8D7F99]' : 'text-[#2A2133] dark:text-[#F4EFF8]'
                      }`}
                    >
                      {m.topic}
                    </p>
                    {m.note && (
                      <p className="text-xs text-[#736480] dark:text-[#B4A6C2] mt-0.5">{m.note}</p>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSubject({
                        ...activeSubject,
                        mistakes: activeSubject.mistakes.filter((x) => x.id !== m.id),
                      })
                    }
                    aria-label="حذف الخطأ"
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#A8536B]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
