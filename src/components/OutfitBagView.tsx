import React, { useMemo, useState } from 'react';
import {
  Backpack,
  Check,
  CloudSun,
  Heart,
  ImagePlus,
  Plus,
  Shirt,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  AppState,
  BagChecklistItem,
  CustomBagList,
  OutfitCategory,
  OutfitItem,
} from '../types/yoyo';
import { ARABIC_DAYS, EGYPT_WEEK_ORDER } from '../utils/timeUtils';

interface OutfitBagViewProps {
  state: AppState;
  onAddOutfit: (outfit: Omit<OutfitItem, 'id'>) => void;
  onUpdateOutfit: (outfit: OutfitItem) => void;
  onDeleteOutfit: (id: string) => void;
  onUpdateBagItems: (items: BagChecklistItem[]) => void;
  onUpdateCustomBagLists: (lists: CustomBagList[]) => void;
  onUpdateWeatherPrefs: (patch: Partial<AppState['preferences']>) => void;
}

const OUTFIT_CATEGORIES: Array<{ value: OutfitCategory; label: string }> = [
  { value: 'lessons', label: 'لبس الدروس' },
  { value: 'center', label: 'لبس السنتر' },
  { value: 'outing', label: 'لبس الخروج' },
  { value: 'home', label: 'لبس البيت' },
  { value: 'comfy', label: 'لبس مريح' },
  { value: 'winter', label: 'لبس شتوي' },
  { value: 'summer', label: 'لبس صيفي' },
];

export const OutfitBagView: React.FC<OutfitBagViewProps> = ({
  state,
  onAddOutfit,
  onUpdateOutfit,
  onDeleteOutfit,
  onUpdateBagItems,
  onUpdateCustomBagLists,
  onUpdateWeatherPrefs,
}) => {
  const todayDow = new Date().getDay();
  const [subTab, setSubTab] = useState<'outfit' | 'bag'>('outfit');
  const [catFilter, setCatFilter] = useState<OutfitCategory | 'all'>('all');

  // Outfit form
  const [name, setName] = useState('');
  const [category, setCategory] = useState<OutfitCategory>('lessons');
  const [description, setDescription] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [assignedDays, setAssignedDays] = useState<number[]>([todayDow]);

  // Live Weather Fetch (Open-Meteo free no-key API)
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState('');

  // Bag states
  const [bagDay, setBagDay] = useState<number>(todayDow);
  const [newBagLabel, setNewBagLabel] = useState('');
  const [newListName, setNewListName] = useState('');

  const handleImageUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxSide = 600;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setImageDataUrl(canvas.toDataURL('image/jpeg', 0.78));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleCreateOutfit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddOutfit({
      name: name.trim(),
      category,
      description: description.trim(),
      imageDataUrl,
      favorite: false,
      needsWashOrPrep: false,
      assignedDays,
    });
    setName('');
    setDescription('');
    setImageDataUrl(undefined);
  };

  const fetchCityWeather = async () => {
    const city = state.preferences.weatherCity.trim() || 'Cairo';
    setWeatherLoading(true);
    setWeatherError('');
    try {
      const geoRes = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=ar`
      );
      const geoData = (await geoRes.json()) as {
        results?: Array<{ latitude: number; longitude: number }>;
      };
      const loc = geoData.results?.[0];
      if (!loc) throw new Error('City not found');

      const wRes = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${loc.latitude}&longitude=${loc.longitude}&current=temperature_2m,weather_code`
      );
      const wData = (await wRes.json()) as {
        current?: { temperature_2m: number; weather_code: number };
      };
      if (wData.current) {
        const temp = Math.round(wData.current.temperature_2m);
        const code = wData.current.weather_code;
        const cond: AppState['preferences']['manualWeatherCondition'] =
          code >= 51 ? 'rainy' : temp <= 17 ? 'cold' : temp >= 28 ? 'sunny' : 'mild';
        onUpdateWeatherPrefs({ manualTempC: temp, manualWeatherCondition: cond });
      }
    } catch {
      setWeatherError('تعذر جلب الطقس تلقائيًا، يمكنكِ تعديله يدويًا بسهولة.');
    } finally {
      setWeatherLoading(false);
    }
  };

  const weatherRecommendation = useMemo(() => {
    const temp = state.preferences.manualTempC;
    const cond = state.preferences.manualWeatherCondition;
    if (cond === 'rainy') {
      return 'الجو ممطر: اختاري جاكيت مقاوم للمياه أو ترينش خفيف، وحذاء مقفول مريح للسنتر، ومتنسيش شنطة مقفولة تحفظ الملازم.';
    }
    if (temp <= 16 || cond === 'cold') {
      return 'الجو بارد: طبقة دافئة مريحة (سويتر صوف ناعم أو كارديجان ثقيل) مع كوفية خفيفة للدرس الصباحي.';
    }
    if (temp >= 28 || cond === 'sunny') {
      return 'الجو دافئ ومشمس: أقمشة قطنية فاتحة ومريحة بتسمح بالتهوية، مع نضارة شمسية وزجاجة مياه في الشنطة.';
    }
    return 'الجو معتدل ولطيف: طقم كاجوال عملي بطبقات خفيفة (تيشيرت قطني مع كارديجان أو قميص مفتوح) مناسب للحركة والسنتر.';
  }, [state.preferences.manualTempC, state.preferences.manualWeatherCondition]);

  // Smart Bag dynamic subject-linked items based on selected day's lessons
  const dayLessons = useMemo(
    () => state.lessons.filter((l) => l.dayOfWeek === bagDay),
    [state.lessons, bagDay]
  );

  const subjectSpecificEssentials = useMemo(() => {
    const items: Array<{ label: string; subjectName: string }> = [];
    const seen = new Set<string>();
    for (const lesson of dayLessons) {
      const subj = state.subjects.find((s) => s.id === lesson.subjectId);
      if (!subj) continue;
      for (const ess of subj.bagEssentials) {
        if (!seen.has(ess)) {
          seen.add(ess);
          items.push({ label: ess, subjectName: subj.name });
        }
      }
    }
    return items;
  }, [dayLessons, state.subjects]);

  const filteredOutfits = state.outfits.filter(
    (o) => catFilter === 'all' || o.category === catFilter
  );

  const laundryItems = state.outfits.filter((o) => o.needsWashOrPrep);

  return (
    <div className="space-y-6">
      {/* Section Switcher */}
      <div className="flex items-center gap-1 p-1 rounded-xl bg-[#EFE8F4] dark:bg-[#251E30] w-fit">
        <button
          type="button"
          onClick={() => setSubTab('outfit')}
          className={`px-4 py-2 rounded-lg text-xs font-medium min-h-[40px] flex items-center gap-1.5 transition-colors ${
            subTab === 'outfit'
              ? 'bg-white dark:bg-[#382D4B] text-[#2A2133] dark:text-[#F4EFF8] shadow-xs'
              : 'text-[#6E5E7C] dark:text-[#B4A6C2]'
          }`}
        >
          <Shirt className="w-4 h-4" />
          <span>لبسي والطقس</span>
        </button>
        <button
          type="button"
          onClick={() => setSubTab('bag')}
          className={`px-4 py-2 rounded-lg text-xs font-medium min-h-[40px] flex items-center gap-1.5 transition-colors ${
            subTab === 'bag'
              ? 'bg-white dark:bg-[#382D4B] text-[#2A2133] dark:text-[#F4EFF8] shadow-xs'
              : 'text-[#6E5E7C] dark:text-[#B4A6C2]'
          }`}
        >
          <Backpack className="w-4 h-4" />
          <span>تجهيز الشنطة الذكي</span>
        </button>
      </div>

      {subTab === 'outfit' ? (
        <div className="space-y-6">
          {/* Weather Outfit Recommendations */}
          <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CloudSun className="w-5 h-5 text-[#9D5C8A] dark:text-[#E5B2D6]" />
                <h2 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
                  اقتراح اللبس حسب الطقس
                </h2>
              </div>
              <label className="flex items-center gap-2 text-xs text-[#5A4D66] dark:text-[#CFC4DC]">
                <input
                  type="checkbox"
                  checked={state.preferences.prepOutfitReminderEnabled}
                  onChange={(e) =>
                    onUpdateWeatherPrefs({ prepOutfitReminderEnabled: e.target.checked })
                  }
                  className="accent-[#9D5C8A]"
                />
                <span>تذكير تجهيز اللبس قبل النوم</span>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <input
                type="text"
                value={state.preferences.weatherCity}
                onChange={(e) => onUpdateWeatherPrefs({ weatherCity: e.target.value })}
                placeholder="المدينة (مثال: القاهرة)"
                className="px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
              />
              <input
                type="number"
                value={state.preferences.manualTempC}
                onChange={(e) => onUpdateWeatherPrefs({ manualTempC: Number(e.target.value) })}
                className="px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm tabular-nums"
              />
              <select
                value={state.preferences.manualWeatherCondition}
                onChange={(e) =>
                  onUpdateWeatherPrefs({
                    manualWeatherCondition: e.target.value as AppState['preferences']['manualWeatherCondition'],
                  })
                }
                className="px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
              >
                <option value="mild">معتدل</option>
                <option value="sunny">مشمس / دافئ</option>
                <option value="cold">بارد</option>
                <option value="rainy">ممطر</option>
                <option value="windy">هواء</option>
              </select>
              <button
                type="button"
                disabled={weatherLoading}
                onClick={fetchCityWeather}
                className="px-4 py-2.5 rounded-xl bg-[#F3E9F7] dark:bg-[#2E223D] text-[#7E4470] dark:text-[#E5B2D6] text-xs font-medium min-h-[42px]"
              >
                {weatherLoading ? 'جاري التحديث...' : 'تحديث طقس المدينة'}
              </button>
            </div>
            {weatherError && <p className="text-xs text-[#B45339]">{weatherError}</p>}
            <p className="text-sm text-[#4C3F58] dark:text-[#DFD4EC] bg-[#FAF7FB] dark:bg-[#251F31] p-3.5 rounded-2xl">
              {weatherRecommendation}
            </p>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Outfits Gallery */}
            <div className="lg:col-span-8 space-y-4">
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setCatFilter('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border ${
                    catFilter === 'all'
                      ? 'bg-[#9D5C8A] border-[#9D5C8A] text-white'
                      : 'border-[#EAE2F0] dark:border-[#342B44] text-[#5A4D66] dark:text-[#CFC4DC]'
                  }`}
                >
                  الكل
                </button>
                {OUTFIT_CATEGORIES.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => setCatFilter(c.value)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium border ${
                      catFilter === c.value
                        ? 'bg-[#9D5C8A] border-[#9D5C8A] text-white'
                        : 'border-[#EAE2F0] dark:border-[#342B44] text-[#5A4D66] dark:text-[#CFC4DC]'
                    }`}
                  >
                    {c.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredOutfits.map((outfit) => (
                  <div
                    key={outfit.id}
                    className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] overflow-hidden flex flex-col"
                  >
                    {outfit.imageDataUrl && (
                      <img
                        src={outfit.imageDataUrl}
                        alt={outfit.name}
                        className="w-full h-44 object-cover"
                      />
                    )}
                    <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h4 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
                            {outfit.name}
                          </h4>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateOutfit({ ...outfit, favorite: !outfit.favorite })
                            }
                            aria-label="تفضيل التنسيق"
                            className={`p-1.5 rounded-lg ${
                              outfit.favorite ? 'text-[#C25C88]' : 'text-[#A091AE]'
                            }`}
                          >
                            <Heart className="w-4 h-4" fill={outfit.favorite ? 'currentColor' : 'none'} />
                          </button>
                        </div>
                        <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">
                          {OUTFIT_CATEGORIES.find((c) => c.value === outfit.category)?.label}
                          {outfit.assignedDays.length > 0
                            ? ` · ${outfit.assignedDays.map((d) => ARABIC_DAYS[d]).join('، ')}`
                            : ''}
                        </p>
                        {outfit.description && (
                          <p className="text-xs text-[#4C3F58] dark:text-[#DFD4EC] leading-relaxed">
                            {outfit.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[#F2ECF6] dark:border-[#2D243B]">
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateOutfit({ ...outfit, needsWashOrPrep: !outfit.needsWashOrPrep })
                          }
                          className={`text-xs font-medium px-2.5 py-1.5 rounded-lg ${
                            outfit.needsWashOrPrep
                              ? 'bg-[#FDF0F5] text-[#9D4E75] dark:bg-[#331F2C] dark:text-[#F0B4CF]'
                              : 'text-[#736480] dark:text-[#B4A6C2]'
                          }`}
                        >
                          {outfit.needsWashOrPrep ? 'يحتاج غسل/تجهيز' : 'جاهز للّبس'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteOutfit(outfit.id)}
                          aria-label={`حذف ${outfit.name}`}
                          className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#A8536B]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {laundryItems.length > 0 && (
                <section className="rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-4 space-y-2">
                  <h4 className="text-xs font-semibold text-[#7E4470] dark:text-[#E5B2D6]">
                    ملابس تحتاج غسلًا أو تجهيزًا ({laundryItems.length})
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {laundryItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => onUpdateOutfit({ ...item, needsWashOrPrep: false })}
                        className="px-3 py-1.5 rounded-xl bg-[#FAF7FB] dark:bg-[#251F31] text-xs flex items-center gap-1.5"
                      >
                        <span>{item.name}</span>
                        <Check className="w-3.5 h-3.5 text-[#5D8A6B]" />
                      </button>
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Add Outfit Form */}
            <form
              onSubmit={handleCreateOutfit}
              className="lg:col-span-4 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-5 space-y-3.5"
            >
              <h3 className="font-display font-bold text-base">إضافة تنسيق جديد</h3>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="اسم التنسيق..."
                className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
              />
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as OutfitCategory)}
                className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
              >
                {OUTFIT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="تفاصيل القطع والألوان والطرحة/الحذاء..."
                className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
              />
              <div>
                <p className="text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1.5">أيام الأسبوع:</p>
                <div className="flex flex-wrap gap-1">
                  {EGYPT_WEEK_ORDER.map((d) => {
                    const active = assignedDays.includes(d);
                    return (
                      <button
                        key={d}
                        type="button"
                        onClick={() =>
                          setAssignedDays((prev) =>
                            prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]
                          )
                        }
                        className={`px-2.5 py-1 rounded-lg text-[11px] border ${
                          active
                            ? 'bg-[#9D5C8A] border-[#9D5C8A] text-white'
                            : 'border-[#EAE2F0] dark:border-[#342B44]'
                        }`}
                      >
                        {ARABIC_DAYS[d]}
                      </button>
                    );
                  })}
                </div>
              </div>
              <label className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-dashed border-[#CBBBD6] dark:border-[#4B3F5E] text-xs cursor-pointer hover:bg-[#FAF7FB] dark:hover:bg-[#251F31]">
                <ImagePlus className="w-4 h-4 text-[#9D5C8A]" />
                <span>{imageDataUrl ? 'تم إرفاق صورة ✓' : 'إضافة صورة للتنسيق (اختياري)'}</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleImageUpload(e.target.files?.[0])}
                />
              </label>
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#9D5C8A] text-white text-sm font-medium min-h-[44px]"
              >
                حفظ التنسيق
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* Smart Bag Checklist Tab */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <section className="lg:col-span-8 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display font-bold text-lg text-[#2A2133] dark:text-[#F4EFF8]">
                  شنطة الخروج الذكية ♡
                </h2>
                <p className="text-xs text-[#736480] dark:text-[#B4A6C2]">
                  بتتغير تلقائيًا حسب حصص اليوم المختار عشان متنسيش أي ملزمة أو أداة
                </p>
              </div>
              <select
                value={bagDay}
                onChange={(e) => setBagDay(Number(e.target.value))}
                className="px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs"
              >
                {EGYPT_WEEK_ORDER.map((d) => (
                  <option key={d} value={d}>
                    {ARABIC_DAYS[d]} {d === todayDow ? '(اليوم)' : ''}
                  </option>
                ))}
              </select>
            </div>

            {subjectSpecificEssentials.length > 0 && (
              <div className="p-4 rounded-2xl bg-[#F8F3FB] dark:bg-[#261E33] space-y-2">
                <p className="text-xs font-semibold text-[#7E4470] dark:text-[#E5B2D6] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>أغراض خاصة بحصص {ARABIC_DAYS[bagDay]}:</span>
                </p>
                <div className="flex flex-wrap gap-2">
                  {subjectSpecificEssentials.map((item, idx) => (
                    <span
                      key={idx}
                      className="text-xs px-3 py-1.5 rounded-xl bg-white dark:bg-[#1D1826] border border-[#E6D9EE] dark:border-[#3D3150]"
                    >
                      {item.label} ({item.subjectName})
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="divide-y divide-[#F2ECF6] dark:divide-[#2D243B]">
              {state.bagItems.map((item) => (
                <div key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBagItems(
                        state.bagItems.map((b) =>
                          b.id === item.id ? { ...b, checked: !b.checked } : b
                        )
                      )
                    }
                    className="flex items-center gap-2.5 flex-1 text-right min-h-[38px]"
                  >
                    <span
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                        item.checked
                          ? 'bg-[#5D8A6B] border-[#5D8A6B] text-white'
                          : 'border-[#D1C3DC] dark:border-[#4B3F5E]'
                      }`}
                    >
                      {item.checked && <Check className="w-3.5 h-3.5" />}
                    </span>
                    <span
                      className={`text-sm ${
                        item.checked ? 'line-through text-[#8D7F99]' : 'text-[#2A2133] dark:text-[#F4EFF8]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBagItems(state.bagItems.filter((b) => b.id !== item.id))
                    }
                    aria-label={`حذف ${item.label}`}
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
                if (!newBagLabel.trim()) return;
                onUpdateBagItems([
                  ...state.bagItems,
                  { id: `bag-${Date.now()}`, label: newBagLabel.trim(), checked: false },
                ]);
                setNewBagLabel('');
              }}
              className="flex gap-2 pt-2"
            >
              <input
                type="text"
                value={newBagLabel}
                onChange={(e) => setNewBagLabel(e.target.value)}
                placeholder="إضافة غرض جديد للشنطة..."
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
          </section>

          {/* Saved Custom Bag Lists */}
          <section className="lg:col-span-4 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-5 space-y-4">
            <h3 className="font-display font-bold text-base">قوائم شنطة محفوظة</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!newListName.trim()) return;
                onUpdateCustomBagLists([
                  ...state.customBagLists,
                  {
                    id: `blist-${Date.now()}`,
                    name: newListName.trim(),
                    items: state.bagItems.map((b) => b.label),
                  },
                ]);
                setNewListName('');
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={newListName}
                onChange={(e) => setNewListName(e.target.value)}
                placeholder="اسم القائمة (مثال: يوم الفيزياء)"
                className="flex-1 px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs"
              />
              <button
                type="submit"
                className="px-3 py-2 rounded-xl bg-[#F3E9F7] dark:bg-[#2E223D] text-[#7E4470] dark:text-[#E5B2D6] text-xs font-medium"
              >
                حفظ الحالية
              </button>
            </form>

            {state.customBagLists.length === 0 ? (
              <p className="text-xs text-[#8C7B9B]">
                احفظي قائمة شنطة مخصصة لرحلات أو أيام محددة لتطبيقها بضغطة واحدة.
              </p>
            ) : (
              <div className="space-y-2">
                {state.customBagLists.map((list) => (
                  <div
                    key={list.id}
                    className="p-3 rounded-2xl bg-[#FAF7FB] dark:bg-[#251F31] flex items-center justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateBagItems(
                          list.items.map((label, idx) => ({
                            id: `restored-${idx}-${Date.now()}`,
                            label,
                            checked: false,
                          }))
                        )
                      }
                      className="text-right flex-1"
                    >
                      <p className="text-xs font-semibold">{list.name}</p>
                      <p className="text-[11px] text-[#736480] tabular-nums">{list.items.length} غرض · اضغطي للتطبيق</p>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateCustomBagLists(
                          state.customBagLists.filter((x) => x.id !== list.id)
                        )
                      }
                      aria-label={`حذف ${list.name}`}
                      className="min-w-[32px] min-h-[32px] flex items-center justify-center text-[#A8536B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
