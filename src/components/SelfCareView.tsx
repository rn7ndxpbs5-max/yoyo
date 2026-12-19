import React, { useState } from 'react';
import { Check, Droplets, Moon, Plus, Sun, Trash2 } from 'lucide-react';
import { DailyHabitsLog, SelfCareTask } from '../types/yoyo';
import { getTodayKey } from '../utils/timeUtils';

interface SelfCareViewProps {
  tasks: SelfCareTask[];
  habitsLogs: Record<string, DailyHabitsLog>;
  onToggleTask: (id: string) => void;
  onAddTask: (period: 'morning' | 'evening', label: string) => void;
  onDeleteTask: (id: string) => void;
  onUpdateHabits: (date: string, log: DailyHabitsLog) => void;
}

export const SelfCareView: React.FC<SelfCareViewProps> = ({
  tasks,
  habitsLogs,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onUpdateHabits,
}) => {
  const today = getTodayKey();
  const [imgError, setImgError] = useState(false);
  const [morningInput, setMorningInput] = useState('');
  const [eveningInput, setEveningInput] = useState('');

  const todayHabits: DailyHabitsLog = habitsLogs[today] || {
    date: today,
    waterCups: 0,
    sleepHours: 7.5,
    lightMovement: false,
    balancedMeals: false,
    screenBreak: false,
  };

  const updateHabit = (patch: Partial<DailyHabitsLog>) => {
    onUpdateHabits(today, { ...todayHabits, ...patch });
  };

  const morningTasks = tasks.filter((t) => t.period === 'morning');
  const eveningTasks = tasks.filter((t) => t.period === 'evening');

  return (
    <div className="space-y-6">
      {/* Gentle Visual Header */}
      <section className="relative overflow-hidden rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826]">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
          <div className="lg:col-span-7 p-6 space-y-2 flex flex-col justify-center">
            <h2 className="font-display font-bold text-xl text-[#2A2133] dark:text-[#F4EFF8]">
              العناية بنفسكِ رفاهية هادئة، مش واجب تقيل ♡
            </h2>
            <p className="text-sm text-[#5A4D66] dark:text-[#CFC4DC] leading-relaxed">
              اهتمامكِ ببشرتكِ وشربكِ للمياه ونومكِ الكافي هو اللي بيديكِ طاقة تكملي بيها يومكِ بحب. اختاري اللي يريحكِ النهارده.
            </p>
          </div>
          <div className="lg:col-span-5 relative min-h-[150px]">
            {!imgError ? (
              <img
                src="/src/assets/images/yoyo_evening_calm_1797539580458.jpg"
                alt="أجواء عناية مسائية هادئة"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#F7EEF4] to-[#EDE5F5] dark:from-[#2B1F2E] dark:to-[#241E30]" />
            )}
          </div>
        </div>
      </section>

      {/* Water & Gentle Daily Habits */}
      <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4">
        <h3 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
          عاداتكِ اللطيفة اليوم
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Water */}
          <div className="p-4 rounded-2xl bg-[#FAF7FB] dark:bg-[#251F31] border border-[#EAE2F0] dark:border-[#342B44] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium flex items-center gap-1.5">
                <Droplets className="w-4 h-4 text-[#5C7FA3]" />
                شرب المياه
              </span>
              <span className="text-sm font-bold tabular-nums">{todayHabits.waterCups} كوب</span>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => updateHabit({ waterCups: Math.max(0, todayHabits.waterCups - 1) })}
                className="flex-1 py-1.5 rounded-lg border border-[#EAE2F0] dark:border-[#3A2F4A] text-sm"
              >
                -
              </button>
              <button
                type="button"
                onClick={() => updateHabit({ waterCups: todayHabits.waterCups + 1 })}
                className="flex-1 py-1.5 rounded-lg bg-[#9D5C8A] text-white text-sm"
              >
                +
              </button>
            </div>
          </div>

          {/* Sleep */}
          <div className="p-4 rounded-2xl bg-[#FAF7FB] dark:bg-[#251F31] border border-[#EAE2F0] dark:border-[#342B44] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium">النوم الكافي</span>
              <span className="text-sm font-bold tabular-nums">{todayHabits.sleepHours} س</span>
            </div>
            <input
              type="range"
              min={4}
              max={11}
              step={0.5}
              value={todayHabits.sleepHours}
              onChange={(e) => updateHabit({ sleepHours: Number(e.target.value) })}
              className="w-full accent-[#9D5C8A]"
            />
          </div>

          {/* Boolean Gentle Habits */}
          {(
            [
              { key: 'lightMovement', label: 'حركة خفيفة / مشي' },
              { key: 'balancedMeals', label: 'تناول الوجبات براحة' },
              { key: 'screenBreak', label: 'راحة من الشاشة' },
            ] as const
          ).map((item) => {
            const active = todayHabits[item.key];
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => updateHabit({ [item.key]: !active })}
                className={`p-4 rounded-2xl border text-right flex items-center justify-between transition-colors ${
                  active
                    ? 'bg-[#EBF5F0] border-[#B8D8C3] text-[#355E42] dark:bg-[#1E3427] dark:border-[#3B6249] dark:text-[#A4D8B6]'
                    : 'bg-[#FAF7FB] border-[#EAE2F0] text-[#4C3F58] dark:bg-[#251F31] dark:border-[#342B44] dark:text-[#D5C9E2]'
                }`}
              >
                <span className="text-xs font-medium">{item.label}</span>
                <span
                  className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                    active ? 'bg-[#5D8A6B] border-[#5D8A6B] text-white' : 'border-[#C9BAD6]'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Morning & Evening Routines */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {(
          [
            {
              period: 'morning' as const,
              title: 'روتين الصباح اللطيف',
              icon: Sun,
              list: morningTasks,
              input: morningInput,
              setInput: setMorningInput,
            },
            {
              period: 'evening' as const,
              title: 'روتين المساء والهدوء',
              icon: Moon,
              list: eveningTasks,
              input: eveningInput,
              setInput: setEveningInput,
            },
          ] as const
        ).map((group) => {
          const Icon = group.icon;
          return (
            <section
              key={group.period}
              className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4"
            >
              <div className="flex items-center gap-2">
                <Icon className="w-5 h-5 text-[#9D5C8A] dark:text-[#E5B2D6]" />
                <h3 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
                  {group.title}
                </h3>
              </div>

              <div className="divide-y divide-[#F2ECF6] dark:divide-[#2D243B]">
                {group.list.map((task) => (
                  <div key={task.id} className="py-2.5 flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleTask(task.id)}
                      className="flex items-center gap-2.5 flex-1 text-right min-h-[38px]"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          task.done
                            ? 'bg-[#9D5C8A] border-[#9D5C8A] text-white'
                            : 'border-[#D1C3DC] dark:border-[#4B3F5E]'
                        }`}
                      >
                        {task.done && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span
                        className={`text-sm ${
                          task.done ? 'line-through text-[#8D7F99]' : 'text-[#2A2133] dark:text-[#F4EFF8]'
                        }`}
                      >
                        {task.label}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(task.id)}
                      aria-label={`حذف ${task.label}`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#A8536B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!group.input.trim()) return;
                  onAddTask(group.period, group.input.trim());
                  group.setInput('');
                }}
                className="flex gap-2 pt-1"
              >
                <input
                  type="text"
                  value={group.input}
                  onChange={(e) => group.setInput(e.target.value)}
                  placeholder="أضيفي خطوة لطيفة للروتين..."
                  className="flex-1 px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
                />
                <button
                  type="submit"
                  className="px-3.5 py-2 rounded-xl bg-[#F3E9F7] dark:bg-[#2E223D] text-[#7E4470] dark:text-[#E5B2D6] text-xs font-medium min-h-[40px] flex items-center gap-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>إضافة</span>
                </button>
              </form>
            </section>
          );
        })}
      </div>
    </div>
  );
};
