import React, { useState } from 'react';
import { Camera, Heart, ImagePlus, Search, Trash2 } from 'lucide-react';
import { MemoryEntry } from '../types/yoyo';
import { formatShortArabicDate, getTodayKey } from '../utils/timeUtils';

interface MemoriesViewProps {
  memories: MemoryEntry[];
  onAddMemory: (entry: Omit<MemoryEntry, 'id' | 'createdAt'>) => void;
  onDeleteMemory: (id: string) => void;
}

export const MemoriesView: React.FC<MemoriesViewProps> = ({
  memories,
  onAddMemory,
  onDeleteMemory,
}) => {
  const today = getTodayKey();
  const [date, setDate] = useState(today);
  const [bestMoment, setBestMoment] = useState('');
  const [smallWin, setSmallWin] = useState('');
  const [gratitude, setGratitude] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState<string | undefined>(undefined);
  const [search, setSearch] = useState('');

  const handlePhotoUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        const maxSide = 700;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        canvas.width = img.width * scale;
        canvas.height = img.height * scale;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          setImageDataUrl(canvas.toDataURL('image/jpeg', 0.8));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bestMoment.trim() && !smallWin.trim() && !gratitude.trim()) return;
    onAddMemory({
      date,
      bestMoment: bestMoment.trim(),
      smallWin: smallWin.trim(),
      gratitude: gratitude.trim(),
      imageDataUrl,
    });
    setBestMoment('');
    setSmallWin('');
    setGratitude('');
    setImageDataUrl(undefined);
  };

  const filtered = memories.filter((m) => {
    if (!search.trim()) return true;
    const q = search.trim();
    return (
      m.bestMoment.includes(q) ||
      m.smallWin.includes(q) ||
      m.gratitude.includes(q) ||
      m.date.includes(q)
    );
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-5 rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4"
      >
        <div className="flex items-center gap-2">
          <Camera className="w-5 h-5 text-[#9D5C8A] dark:text-[#E5B2D6]" />
          <h2 className="font-display font-bold text-lg">ذكريات صغيرة (Little Memories) ♡</h2>
        </div>

        <div>
          <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1">التاريخ</label>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="w-full px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs tabular-nums"
          />
        </div>

        <div>
          <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
            أجمل لحظة في اليوم
          </label>
          <textarea
            rows={2}
            value={bestMoment}
            onChange={(e) => setBestMoment(e.target.value)}
            placeholder="موقف لطيف، ضحكة، كوباية شاي هادية..."
            className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
            إنجاز صغير فخورة بيه
          </label>
          <input
            type="text"
            value={smallWin}
            onChange={(e) => setSmallWin(e.target.value)}
            placeholder="حتى لو صفحة واحدة أو التزام بشرب المياه..."
            className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
          />
        </div>

        <div>
          <label className="block text-xs text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
            حاجة ممتنة لها النهارده
          </label>
          <input
            type="text"
            value={gratitude}
            onChange={(e) => setGratitude(e.target.value)}
            placeholder="الحمد لله على..."
            className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
          />
        </div>

        <label className="flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border border-dashed border-[#CBBBD6] dark:border-[#4B3F5E] text-xs cursor-pointer hover:bg-[#FAF7FB] dark:hover:bg-[#251F31]">
          <ImagePlus className="w-4 h-4 text-[#9D5C8A]" />
          <span>{imageDataUrl ? 'تم إرفاق صورة للذكرى ✓' : 'إضافة صورة للذكرى (اختياري)'}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
          />
        </label>

        <button
          type="submit"
          className="w-full py-2.5 rounded-xl bg-[#9D5C8A] text-white text-sm font-medium min-h-[44px]"
        >
          حفظ الذكرى ♡
        </button>
      </form>

      <div className="lg:col-span-7 space-y-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#8C7B9B] absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ابحثي في ذكرياتكِ..."
            className="w-full pr-10 pl-3 py-2.5 rounded-2xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] text-sm"
          />
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-8 text-center">
            <p className="text-sm text-[#736480] dark:text-[#B4A6C2]">
              ابدئي بتسجيل أول ذكرى حلوة عشان ترجعيلها في الأيام الصعبة وتشوفي قد إيه يومكِ مليان تفاصيل جميلة ♡
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((m) => (
              <article
                key={m.id}
                className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] overflow-hidden"
              >
                {m.imageDataUrl && (
                  <img
                    src={m.imageDataUrl}
                    alt={m.bestMoment || 'ذكرى ليويو'}
                    className="w-full max-h-64 object-cover"
                  />
                )}
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#9D5C8A] dark:text-[#E5B2D6] tabular-nums">
                      {formatShortArabicDate(m.date)} · {m.date}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteMemory(m.id)}
                      aria-label="حذف الذكرى"
                      className="min-w-[36px] min-h-[36px] flex items-center justify-center text-[#A8536B]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {m.bestMoment && (
                    <p className="text-sm text-[#2A2133] dark:text-[#F4EFF8] leading-relaxed">
                      {m.bestMoment}
                    </p>
                  )}
                  {m.smallWin && (
                    <p className="text-xs text-[#5D8A6B] dark:text-[#8DC49E]">
                      إنجاز صغير: {m.smallWin}
                    </p>
                  )}
                  {m.gratitude && (
                    <p className="text-xs text-[#736480] dark:text-[#B4A6C2] flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-[#C27494] shrink-0" />
                      <span>امتنان: {m.gratitude}</span>
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
