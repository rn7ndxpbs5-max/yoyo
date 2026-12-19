import React, { useState } from 'react';
import { Bell, Download, Lock, ShieldAlert, Sparkles, Trash2, Upload } from 'lucide-react';
import { exportBackupJson, parseBackupJson } from '../services/storageService';
import {
  AppState,
  EncouragementStyle,
  PrivateDataState,
  ReminderSettings,
  StudyTimePreference,
  UserPreferences,
} from '../types/yoyo';

interface SettingsViewProps {
  state: AppState;
  privateData: PrivateDataState;
  onUpdatePreferences: (patch: Partial<UserPreferences>) => void;
  onUpdateReminders: (patch: Partial<ReminderSettings>) => void;
  onSetPin: (pin: string | null) => Promise<void>;
  onImportBackup: (appState: AppState, privateData?: PrivateDataState) => void;
  onClearAll: () => void;
  onNotifyToast: (msg: string) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  privateData,
  onUpdatePreferences,
  onUpdateReminders,
  onSetPin,
  onImportBackup,
  onClearAll,
  onNotifyToast,
}) => {
  const [newPin, setNewPin] = useState('');
  const [includePrivateExport, setIncludePrivateExport] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const requestBrowserNotifications = async () => {
    if (typeof Notification === 'undefined') {
      onNotifyToast('المتصفح الحالي لا يدعم إشعارات سطح المكتب.');
      return;
    }
    const perm = await Notification.requestPermission();
    if (perm === 'granted') {
      onUpdateReminders({ browserEnabled: true });
      onNotifyToast('تم تفعيل إشعارات المتصفح بلطف ♡');
    } else {
      onUpdateReminders({ browserEnabled: false });
      onNotifyToast('لم يتم منح إذن الإشعارات، وستظل التنبيهات داخل التطبيق تعمل.');
    }
  };

  const handleExport = () => {
    const json = exportBackupJson(state, privateData, includePrivateExport);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `yoyo-haya-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    onNotifyToast('تم تحميل النسخة الاحتياطية بنجاح ♡');
  };

  const handleImportFile = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = parseBackupJson(String(reader.result));
        onImportBackup(parsed.appState, parsed.privateData);
        onNotifyToast('تم استيراد النسخة الاحتياطية واستعادة بياناتكِ ♡');
      } catch (err) {
        onNotifyToast(err instanceof Error ? err.message : 'فشل قراءة ملف النسخة الاحتياطية.');
      }
    };
    reader.readAsText(file);
  };

  const learnedBestPeriod = (() => {
    const { completedMorningSessions, completedAfternoonSessions, completedEveningSessions } =
      state.adaptive;
    const total = completedMorningSessions + completedAfternoonSessions + completedEveningSessions;
    if (total === 0) return 'لم يُسجل نمط كافٍ بعد — يتعلم التطبيق تلقائيًا مع كل جلسة تنهينها.';
    if (completedMorningSessions >= completedAfternoonSessions && completedMorningSessions >= completedEveningSessions) {
      return `تُظهر بياناتكِ نشاطًا أعلى في الفترة الصباحية (${completedMorningSessions} جلسة منجزة).`;
    }
    if (completedEveningSessions >= completedMorningSessions && completedEveningSessions >= completedAfternoonSessions) {
      return `تُظهر بياناتكِ تركيزًا أفضل في الفترة المسائية (${completedEveningSessions} جلسة منجزة).`;
    }
    return `تُظهر بياناتكِ نشاطًا جيدًا في فترة بعد الظهر (${completedAfternoonSessions} جلسة منجزة).`;
  })();

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Adaptive Learning & Preferences */}
      <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[#9D5C8A] dark:text-[#E5B2D6]" />
          <h2 className="font-display font-bold text-lg">تفضيلاتكِ ونظام التكيف الذكي</h2>
        </div>

        <div className="p-4 rounded-2xl bg-[#FAF7FB] dark:bg-[#251F31] border border-[#EAE2F0] dark:border-[#342B44] space-y-1">
          <p className="text-xs font-semibold text-[#7E4470] dark:text-[#E5B2D6]">
            ما تعلمه التطبيق من إيقاعكِ حتى الآن:
          </p>
          <p className="text-xs text-[#5A4D66] dark:text-[#CFC4DC]">
            {learnedBestPeriod} · متوسط مدة التركيز الفعلية: {state.adaptive.averageActualFocusMinutes} دقيقة.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
              الوقت المفضل للمذاكرة
            </label>
            <select
              value={state.preferences.preferredStudyTime}
              onChange={(e) =>
                onUpdatePreferences({ preferredStudyTime: e.target.value as StudyTimePreference })
              }
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            >
              <option value="balanced">متوازن حسب الفراغ</option>
              <option value="morning">صباحًا</option>
              <option value="afternoon">بعد الظهر</option>
              <option value="evening">مساءً</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
              أسلوب التشجيع المفضل
            </label>
            <select
              value={state.preferences.encouragementStyle}
              onChange={(e) =>
                onUpdatePreferences({ encouragementStyle: e.target.value as EncouragementStyle })
              }
              className="w-full px-3 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            >
              <option value="gentle">هادئ وحنون</option>
              <option value="warm_friend">ودود زي صاحبتكِ</option>
              <option value="practical">عملي ومباشر بلطف</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
              مدة التركيز المناسبة لكِ ({state.preferences.preferredFocusMinutes} دقيقة)
            </label>
            <input
              type="range"
              min={25}
              max={60}
              step={5}
              value={state.preferences.preferredFocusMinutes}
              onChange={(e) =>
                onUpdatePreferences({ preferredFocusMinutes: Number(e.target.value) })
              }
              className="w-full accent-[#9D5C8A]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC] mb-1">
              مدة الراحة بين الجلسات ({state.preferences.preferredBreakMinutes} دقيقة)
            </label>
            <input
              type="range"
              min={5}
              max={25}
              step={5}
              value={state.preferences.preferredBreakMinutes}
              onChange={(e) =>
                onUpdatePreferences({ preferredBreakMinutes: Number(e.target.value) })
              }
              className="w-full accent-[#9D5C8A]"
            />
          </div>
        </div>
      </section>

      {/* Reminders & Browser Notifications */}
      <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-[#9D5C8A] dark:text-[#E5B2D6]" />
            <h2 className="font-display font-bold text-lg">التذكيرات والإشعارات</h2>
          </div>
          <button
            type="button"
            onClick={requestBrowserNotifications}
            className="px-4 py-2 rounded-xl bg-[#F3E9F7] dark:bg-[#2E223D] text-[#7E4470] dark:text-[#E5B2D6] text-xs font-medium min-h-[40px]"
          >
            {state.reminders.browserEnabled ? 'إشعارات المتصفح مفعّلة ✓' : 'تفعيل إشعارات المتصفح'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {(
            [
              { key: 'lessonReminder', label: 'تذكير قبل موعد الدرس' },
              { key: 'studyStartReminder', label: 'تذكير ببداية جلسة المذاكرة' },
              { key: 'breakReminder', label: 'تذكير بوقت الراحة' },
              { key: 'bagPrepReminder', label: 'تذكير تجهيز الشنطة' },
              { key: 'examReminder', label: 'تذكير الامتحانات القادمة' },
              { key: 'sleepReminder', label: 'تذكير وقت النوم' },
            ] as const
          ).map((item) => (
            <label
              key={item.key}
              className="flex items-center justify-between p-3 rounded-2xl bg-[#FAF7FB] dark:bg-[#251F31] text-sm cursor-pointer"
            >
              <span>{item.label}</span>
              <input
                type="checkbox"
                checked={state.reminders[item.key]}
                onChange={(e) => onUpdateReminders({ [item.key]: e.target.checked })}
                className="accent-[#9D5C8A] w-4 h-4"
              />
            </label>
          ))}
        </div>

        <div className="flex items-center gap-3 pt-1">
          <label className="text-xs text-[#5A4D66] dark:text-[#CFC4DC]">موعد تذكير النوم:</label>
          <input
            type="time"
            value={state.reminders.bedtimeHour}
            onChange={(e) => onUpdateReminders({ bedtimeHour: e.target.value })}
            className="px-3 py-1.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-xs tabular-nums"
          />
        </div>
      </section>

      {/* Privacy, PIN, Backup & Data Control */}
      <section className="rounded-3xl border border-[#EAE2F0] dark:border-[#342B44] bg-white dark:bg-[#1D1826] p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Lock className="w-5 h-5 text-[#9D5C8A] dark:text-[#E5B2D6]" />
          <h2 className="font-display font-bold text-lg">إدارة البيانات والخصوصية</h2>
        </div>

        <div className="p-4 rounded-2xl bg-[#FFF9F2] dark:bg-[#2A221B] border border-[#EFE0CE] dark:border-[#493A2B] flex items-start gap-3">
          <ShieldAlert className="w-5 h-5 text-[#B47A39] shrink-0 mt-0.5" />
          <p className="text-xs text-[#5A4630] dark:text-[#E8D2BA] leading-relaxed">
            تنبيه شفافية مهم: جميع بياناتكِ محفوظة محليًا على جهازكِ عبر <strong>localStorage</strong> مع فصل بيانات الدورة والملاحظات الخاصة في مساحة مستقلة. يُرجى العلم أن تخزين المتصفح المحلي ليس تخزينًا مشفرًا على مستوى القرص، وقد تُفقد البيانات عند مسح بيانات المتصفح، لذا ننصح بأخذ نسخة احتياطية JSON دوريًا.
          </p>
        </div>

        {/* Optional PIN */}
        <div className="space-y-2">
          <label className="block text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC]">
            رمز قفل قسم الخصوصية (اختياري)
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              type="password"
              value={newPin}
              onChange={(e) => setNewPin(e.target.value)}
              placeholder="اكتبي رمزًا سريًا جديدًا..."
              className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] bg-[#FAF7FB] dark:bg-[#251F31] text-sm"
            />
            <button
              type="button"
              onClick={async () => {
                if (!newPin.trim()) return;
                await onSetPin(newPin.trim());
                setNewPin('');
              }}
              className="px-4 py-2 rounded-xl bg-[#9D5C8A] text-white text-xs font-medium min-h-[40px]"
            >
              {privateData.pinHash ? 'تغيير الرمز' : 'تعيين رمز'}
            </button>
            {privateData.pinHash && (
              <button
                type="button"
                onClick={() => onSetPin(null)}
                className="px-4 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] text-xs font-medium min-h-[40px]"
              >
                إلغاء القفل
              </button>
            )}
          </div>
        </div>

        {/* Export & Import */}
        <div className="pt-3 border-t border-[#F2ECF6] dark:border-[#2D243B] space-y-3">
          <label className="flex items-center gap-2 text-xs text-[#5A4D66] dark:text-[#CFC4DC] cursor-pointer">
            <input
              type="checkbox"
              checked={includePrivateExport}
              onChange={(e) => setIncludePrivateExport(e.target.checked)}
              className="accent-[#9D5C8A]"
            />
            <span>تضمين السجل الخاص في ملف النسخة الاحتياطية</span>
          </label>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="px-4 py-2.5 rounded-xl bg-[#2A2133] dark:bg-[#F3E9F7] text-white dark:text-[#2A2133] text-xs font-medium min-h-[42px] flex items-center gap-1.5"
            >
              <Download className="w-4 h-4" />
              <span>تصدير نسخة احتياطية JSON</span>
            </button>

            <label className="px-4 py-2.5 rounded-xl border border-[#DFD2E8] dark:border-[#3E3352] text-xs font-medium min-h-[42px] flex items-center gap-1.5 cursor-pointer hover:bg-[#FAF7FB] dark:hover:bg-[#272034]">
              <Upload className="w-4 h-4" />
              <span>استيراد نسخة احتياطية</span>
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => handleImportFile(e.target.files?.[0])}
              />
            </label>

            <button
              type="button"
              onClick={() => setConfirmClearOpen(true)}
              className="px-4 py-2.5 rounded-xl border border-[#E7B6A8] text-[#B45339] dark:text-[#F09A84] text-xs font-medium min-h-[42px] flex items-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>حذف جميع البيانات</span>
            </button>
          </div>
        </div>
      </section>

      {confirmClearOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setConfirmClearOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#1E1828] border border-[#EAE2F0] dark:border-[#342B44] p-6 space-y-4"
          >
            <h3 className="font-display font-bold text-base text-[#B45339] dark:text-[#F09A84]">
              تأكيد حذف جميع البيانات
            </h3>
            <p className="text-xs text-[#5A4D66] dark:text-[#CFC4DC] leading-relaxed">
              هل أنتِ متأكدة من مسح كل البيانات المحفوظة على هذا المتصفح وإعادة التطبيق للحالة الافتراضية؟ لا يمكن التراجع عن هذه الخطوة بدون نسخة احتياطية.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmClearOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] text-xs font-medium min-h-[40px]"
              >
                تراجع
              </button>
              <button
                type="button"
                onClick={() => {
                  onClearAll();
                  setConfirmClearOpen(false);
                }}
                className="px-4 py-2 rounded-xl bg-[#B45339] text-white text-xs font-medium min-h-[40px]"
              >
                نعم، احذف كل شيء
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
