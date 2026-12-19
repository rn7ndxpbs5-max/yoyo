import React, { useMemo, useState } from 'react';
import { Check, Plus, ShoppingBag, Trash2, Wallet } from 'lucide-react';
import {
  ExpenseEntry,
  LifeActivity,
  LifeCategory,
  ShoppingItem,
} from '../types/yoyo';
import { addDaysToKey, getTodayKey } from '../utils/timeUtils';

interface MyLifeViewProps {
  activities: LifeActivity[];
  shoppingList: ShoppingItem[];
  expenses: ExpenseEntry[];
  onAddActivity: (item: Omit<LifeActivity, 'id'>) => void;
  onToggleActivity: (id: string) => void;
  onDeleteActivity: (id: string) => void;
  onAddShopping: (name: string) => void;
  onToggleShopping: (id: string) => void;
  onDeleteShopping: (id: string) => void;
  onAddExpense: (exp: Omit<ExpenseEntry, 'id'>) => void;
  onDeleteExpense: (id: string) => void;
}

const LIFE_CATEGORIES: Array<{ value: LifeCategory; label: string }> = [
  { value: 'family', label: 'وقت العائلة' },
  { value: 'friends', label: 'وقت الأصدقاء' },
  { value: 'calls', label: 'مكالمات' },
  { value: 'outing', label: 'خروجات' },
  { value: 'hobby', label: 'هوايات' },
  { value: 'movie', label: 'مشاهدة أفلام' },
  { value: 'shopping', label: 'تسوق' },
  { value: 'home_task', label: 'مهام منزلية' },
];

const EXPENSE_CATEGORIES: Array<{ value: ExpenseEntry['category']; label: string }> = [
  { value: 'food', label: 'أكل وسناك' },
  { value: 'transport', label: 'مواصلات' },
  { value: 'study_supplies', label: 'ملازم وأدوات' },
  { value: 'shopping', label: 'مشتريات ولبس' },
  { value: 'selfcare', label: 'عناية شخصية' },
  { value: 'other', label: 'أخرى' },
];

export const MyLifeView: React.FC<MyLifeViewProps> = ({
  activities,
  shoppingList,
  expenses,
  onAddActivity,
  onToggleActivity,
  onDeleteActivity,
  onAddShopping,
  onToggleShopping,
  onDeleteShopping,
  onAddExpense,
  onDeleteExpense,
}) => {
  const today = getTodayKey();
  const [tab, setTab] = useState<'activities' | 'expenses' | 'shopping'>('activities');

  // Activity form
  const [actTitle, setActTitle] = useState('');
  const [actCat, setActCat] = useState<LifeCategory>('family');
  const [actDate, setActDate] = useState(today);
  const [actTime, setActTime] = useState('');

  // Expense form
  const [expAmount, setExpAmount] = useState('');
  const [expReason, setExpReason] = useState('');
  const [expCat, setExpCat] = useState<ExpenseEntry['category']>('food');
  const [expDate, setExpDate] = useState(today);

  // Shopping form
  const [shopInput, setShopInput] = useState('');

  const expenseTotals = useMemo(() => {
    const weekStart = addDaysToKey(today, -6);
    const monthPrefix = today.slice(0, 7);
    let dayTotal = 0;
    let weekTotal = 0;
    let monthTotal = 0;
    for (const e of expenses) {
      if (e.date === today) dayTotal += e.amount;
      if (e.date >= weekStart && e.date <= today) weekTotal += e.amount;
      if (e.date.startsWith(monthPrefix)) monthTotal += e.amount;
    }
    return { dayTotal, weekTotal, monthTotal };
  }, [expenses, today]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display font-bold text-lg text-[#2A2133] dark:text-[#F4EFF8]">
            حياتي بعيدًا عن المذاكرة ♡
          </h2>
          <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">
            مساحتكِ الخاصة للعائلة والأصحاب والخروجات والمصروف الشخصي
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFE8F4] dark:bg-[#251E30]">
          <button
            type="button"
            onClick={() => setTab('activities')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium min-h-[38px] ${
              tab === 'activities'
                ? 'bg-white dark:bg-[#382D4B] text-[#2A2133] dark:text-[#F4EFF8] shadow-xs'
                : 'text-[#6E5E7C] dark:text-[#B4A6C2]'
            }`}
          >
            الأنشطة والحياة
          </button>
          <button
            type="button"
            onClick={() => setTab('expenses')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium min-h-[38px] ${
              tab === 'expenses'
                ? 'bg-white dark:bg-[#382D4B] text-[#2A2133] dark:text-[#F4EFF8] shadow-xs'
                : 'text-[#6E5E7C] dark:text-[#B4A6C2]'
            }`}
          >
            المصروف اليومي
          </button>
          <button
            type="button"
            onClick={() => setTab('shopping')}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium min-h-[38px] ${
              tab === 'shopping'
                ? 'bg-white dark:bg-[#382D4B] text-[#2A2133] dark:text-[#F4EFF8] shadow-xs'
                : 'text-[#6E5E7C] dark:text-[#B4A6C2]'
            }`}
          >
            قائمة المشتريات
          </button>
        </div>
      </div>

      {tab === 'activities' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-3">
            {activities.length === 0 ? (
              <p className="text-sm text-[#736480] dark:text-[#B4A6C2] py-8 text-center">
                أضيفي خروجة أو مكالمة أو فيلم أو وقت للعائلة عشان يومكِ يفضل متوازن ♡
              </p>
            ) : (
              <div className="divide-y divide-[#F2ECF6] dark:divide-[#2D243B]">
                {activities.map((act) => (
                  <div key={act.id} className="py-3 flex items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => onToggleActivity(act.id)}
                      className="flex items-center gap-3 text-right flex-1 min-h-[40px]"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          act.done
                            ? 'bg-[#9D5C8A] border-[#9D5C8A] text-white'
                            : 'border-[#D1C3DC] dark:border-[#4B3F5E]'
                        }`}
                      >
                        {act.done && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div>
                        <p
                          className={`text-sm font-medium ${
                            act.done ? 'line-through text-[#8D7F99]' : 'text-[#2A2133] dark:text-[#F4EFF8]'
                          }`}
                        >
                          {act.title}
                        </p>
                        <p className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums">
                          {LIFE_CATEGORIES.find((c) => c.value === act.category)?.label} · {act.date}
                          {act.time ? ` · ${act.time}` : ''}
                        </p>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteActivity(act.id)}
                      aria-label={`حذف ${act.title}`}
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#A8536B]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!actTitle.trim()) return;
              onAddActivity({
                title: actTitle.trim(),
                category: actCat,
                date: actDate,
                time: actTime || undefined,
                done: false,
              });
              setActTitle('');
            }}
            className="lg:col-span-4 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-5 space-y-3"
          >
            <h3 className="font-display font-bold text-base">إضافة نشاط شخصي</h3>
            <select
              value={actCat}
              onChange={(e) => setActCat(e.target.value as LifeCategory)}
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            >
              {LIFE_CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={actTitle}
              onChange={(e) => setActTitle(e.target.value)}
              placeholder="مثال: مكالمة صحبتي، قعدة عائلية، رسم..."
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={actDate}
                onChange={(e) => setActDate(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs tabular-nums"
              />
              <input
                type="time"
                value={actTime}
                onChange={(e) => setActTime(e.target.value)}
                className="px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs tabular-nums"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#9D5C8A] text-white text-sm font-medium min-h-[44px]"
            >
              إضافة لحياتي
            </button>
          </form>
        </div>
      )}

      {tab === 'expenses' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4">
              <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">مصروف اليوم</p>
              <p className="mt-1 font-display font-bold text-2xl tabular-nums text-[#2A2133] dark:text-[#F4EFF8]">
                {expenseTotals.dayTotal.toFixed(0)} ج.م
              </p>
            </div>
            <div className="rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4">
              <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">مصروف الأسبوع</p>
              <p className="mt-1 font-display font-bold text-2xl tabular-nums text-[#2A2133] dark:text-[#F4EFF8]">
                {expenseTotals.weekTotal.toFixed(0)} ج.م
              </p>
            </div>
            <div className="rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4">
              <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">مصروف الشهر</p>
              <p className="mt-1 font-display font-bold text-2xl tabular-nums text-[#9D5C8A] dark:text-[#E5B2D6]">
                {expenseTotals.monthTotal.toFixed(0)} ج.م
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6">
              {expenses.length === 0 ? (
                <p className="text-sm text-[#736480] text-center py-6">
                  مفيش مصاريف متسجلة لسه.
                </p>
              ) : (
                <div className="divide-y divide-[#F2ECF6] dark:divide-[#2D243B]">
                  {expenses.map((exp) => (
                    <div key={exp.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#2A2133] dark:text-[#F4EFF8]">
                          {exp.reason}
                        </p>
                        <p className="text-xs text-[#736480] dark:text-[#B4A6C2] tabular-nums">
                          {EXPENSE_CATEGORIES.find((c) => c.value === exp.category)?.label} · {exp.date}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-display font-bold text-sm tabular-nums text-[#9D5C8A] dark:text-[#E5B2D6]">
                          {exp.amount} ج.م
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteExpense(exp.id)}
                          aria-label="حذف المصروف"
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

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const amt = Number(expAmount);
                if (!expReason.trim() || !amt || amt <= 0) return;
                onAddExpense({
                  date: expDate,
                  amount: amt,
                  reason: expReason.trim(),
                  category: expCat,
                });
                setExpAmount('');
                setExpReason('');
              }}
              className="lg:col-span-4 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-5 space-y-3"
            >
              <h3 className="font-display font-bold text-base flex items-center gap-2">
                <Wallet className="w-4 h-4 text-[#9D5C8A]" />
                <span>تسجيل مصروف</span>
              </h3>
              <input
                type="number"
                required
                min={1}
                step="0.5"
                value={expAmount}
                onChange={(e) => setExpAmount(e.target.value)}
                placeholder="المبلغ (جنيه)"
                className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm tabular-nums"
              />
              <input
                type="text"
                required
                value={expReason}
                onChange={(e) => setExpReason(e.target.value)}
                placeholder="سبب الشراء..."
                className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
              />
              <select
                value={expCat}
                onChange={(e) => setExpCat(e.target.value as ExpenseEntry['category'])}
                className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={expDate}
                onChange={(e) => setExpDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs tabular-nums"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#9D5C8A] text-white text-sm font-medium min-h-[44px]"
              >
                حفظ المصروف
              </button>
            </form>
          </div>
        </div>
      )}

      {tab === 'shopping' && (
        <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4 max-w-2xl">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#9D5C8A]" />
            <h3 className="font-display font-bold text-base">المشتريات والاحتياجات</h3>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!shopInput.trim()) return;
              onAddShopping(shopInput.trim());
              setShopInput('');
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={shopInput}
              onChange={(e) => setShopInput(e.target.value)}
              placeholder="اكتبي أي حاجة محتاجة تشتريها..."
              className="flex-1 px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#9D5C8A] text-white text-xs font-medium min-h-[42px] flex items-center gap-1"
            >
              <Plus className="w-4 h-4" />
              <span>إضافة</span>
            </button>
          </form>

          {shoppingList.length === 0 ? (
            <p className="text-xs text-[#8C7B9B] py-4">قائمة المشتريات فاضية حاليًا.</p>
          ) : (
            <div className="divide-y divide-[#F2ECF6] dark:divide-[#2D243B]">
              {shoppingList.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleShopping(item.id)}
                    className="flex items-center gap-2.5 flex-1 text-right min-h-[38px]"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center ${
                        item.bought
                          ? 'bg-[#5D8A6B] border-[#5D8A6B] text-white'
                          : 'border-[#D1C3DC] dark:border-[#4B3F5E]'
                      }`}
                    >
                      {item.bought && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span className={item.bought ? 'line-through text-[#8D7F99] text-sm' : 'text-sm'}>
                      {item.name}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteShopping(item.id)}
                    aria-label={`حذف ${item.name}`}
                    className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#A8536B]"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
