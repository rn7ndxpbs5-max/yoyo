import React, { useState } from 'react';
import {
  BarChart3,
  BookOpen,
  CalendarDays,
  Camera,
  Coffee,
  FileCheck2,
  Heart,
  Home,
  Menu,
  Moon,
  Settings,
  Shirt,
  Sparkles,
  Sun,
  Wand2,
  X,
  HeartHandshake,
  MessageCircleHeart,
} from 'lucide-react';
import { NavSection } from '../types/yoyo';

export interface NavItemConfig {
  id: NavSection;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItemConfig[] = [
  { id: 'home', label: 'الرئيسية', icon: Home },
  { id: 'schedule', label: 'جدول الأسبوع', icon: CalendarDays },
  { id: 'study', label: 'المذاكرة', icon: Sparkles },
  { id: 'subjects', label: 'المواد', icon: BookOpen },
  { id: 'exams', label: 'الامتحانات', icon: FileCheck2 },
  { id: 'prayer', label: 'الصلاة', icon: Heart },
  { id: 'selfcare', label: 'العناية', icon: Coffee },
  { id: 'outfit', label: 'لبسي وتجهيزي', icon: Shirt },
  { id: 'life', label: 'حياتي', icon: HeartHandshake },
  { id: 'memories', label: 'ذكرياتي', icon: Camera },
  { id: 'assistant', label: 'المساعد الذكي', icon: MessageCircleHeart },
  { id: 'stats', label: 'الإحصائيات', icon: BarChart3 },
  { id: 'settings', label: 'الإعدادات', icon: Settings },
];

const MOBILE_PRIMARY_TABS: NavSection[] = ['home', 'schedule', 'study', 'assistant'];

interface LayoutShellProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOrganizeDay: () => void;
  periodModeActive: boolean;
  toast: { id: string; message: string; tone?: 'info' | 'warm' | 'success' } | null;
  children: React.ReactNode;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({
  activeSection,
  onSelectSection,
  theme,
  onToggleTheme,
  onOrganizeDay,
  periodModeActive,
  toast,
  children,
}) => {
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const activeConfig = NAV_ITEMS.find((i) => i.id === activeSection) || NAV_ITEMS[0];

  const handleNavClick = (id: NavSection) => {
    onSelectSection(id);
    setMobileDrawerOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#FAF7FB] text-[#2A2133] dark:bg-[#14101A] dark:text-[#F4EFF8] transition-colors duration-200">
      {/* Desktop Right Sidebar (RTL) */}
      <aside className="hidden lg:flex lg:fixed lg:inset-y-0 lg:right-0 lg:w-64 lg:flex-col border-l border-[#EAE2F0] dark:border-[#2E253B] bg-white/90 dark:bg-[#1B1624]/95 backdrop-blur-md z-30">
        <div className="p-5 border-b border-[#EAE2F0] dark:border-[#2E253B] flex items-center gap-3">
          {!avatarError ? (
            <img
              src="/src/assets/images/yoyo_portrait_avatar_1797539579556.jpg"
              alt="يويو هيا"
              referrerPolicy="no-referrer"
              onError={() => setAvatarError(true)}
              className="w-11 h-11 rounded-2xl object-cover shrink-0 border border-[#E5D9EC] dark:border-[#3A2F4A]"
            />
          ) : (
            <div className="w-11 h-11 rounded-2xl bg-[#F2E7F7] dark:bg-[#2F2540] flex items-center justify-center shrink-0 text-[#9D5C8A] dark:text-[#D79AC5] font-display font-bold">
              ي
            </div>
          )}
          <div className="min-w-0">
            <div className="font-display font-bold text-lg leading-tight truncate text-[#2A2133] dark:text-[#F4EFF8]">
              يويو هيا ♡
            </div>
            <p className="text-xs text-[#736480] dark:text-[#B4A6C2] truncate">
              عالمكِ الصغير، على إيقاعكِ
            </p>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="القائمة الرئيسية">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors min-h-[44px] text-right ${
                  isActive
                    ? 'bg-[#F3E9F7] text-[#7E4470] dark:bg-[#2E223D] dark:text-[#E5B2D6] font-semibold'
                    : 'text-[#5A4D66] dark:text-[#BFB2CD] hover:bg-[#F7F2FA] dark:hover:bg-[#251E30]'
                }`}
              >
                <Icon className="w-[18px] h-[18px] shrink-0" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-[#EAE2F0] dark:border-[#2E253B] space-y-2">
          {periodModeActive && (
            <button
              type="button"
              onClick={() => handleNavClick('prayer')}
              className="w-full text-right px-3 py-2 rounded-xl bg-[#FDF0F5] dark:bg-[#311F2D] text-[#9D4E75] dark:text-[#F0B4CF] text-xs font-medium transition-colors"
            >
              وضع الراحة مفعّل حاليًا ♡
            </button>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-[#EAE2F0] dark:border-[#342B44] text-xs font-medium text-[#5A4D66] dark:text-[#CFC4DC] hover:bg-[#F7F2FA] dark:hover:bg-[#251E30] min-h-[44px] transition-colors"
          >
            <span>{theme === 'light' ? 'الوضع الداكن الهادئ' : 'الوضع الفاتح الناعم'}</span>
            {theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="lg:pr-64 flex flex-col min-h-screen pb-20 lg:pb-8">
        {/* Clean 3-Zone Top Bar */}
        <header className="sticky top-0 z-20 h-14 lg:h-16 px-4 lg:px-8 flex items-center justify-between gap-4 bg-[#FAF7FB]/90 dark:bg-[#14101A]/90 backdrop-blur-md border-b border-[#EAE2F0] dark:border-[#2E253B]">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden font-display font-bold text-base whitespace-nowrap shrink-0 text-[#9D5C8A] dark:text-[#D79AC5]">
              يويو هيا ♡
            </span>
            <span className="lg:hidden text-[#C7B9D3] dark:text-[#4B3F5E]" aria-hidden="true">/</span>
            <h1 className="font-display font-bold text-base lg:text-lg truncate text-[#2A2133] dark:text-[#F4EFF8]">
              {activeConfig.label}
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'تبديل للوضع الداكن' : 'تبديل للوضع الفاتح'}
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#5A4D66] dark:text-[#CFC4DC] hover:bg-[#F1EAF5] dark:hover:bg-[#251E30] transition-colors"
            >
              {theme === 'light' ? <Moon className="w-5 h-5" /> : <Sun className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={onOrganizeDay}
              className="px-4 py-2 rounded-xl bg-[#9D5C8A] hover:bg-[#8A4D78] dark:bg-[#B874A5] dark:hover:bg-[#A66293] text-white text-xs sm:text-sm font-medium whitespace-nowrap shrink-0 min-h-[40px] flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Wand2 className="w-4 h-4 shrink-0" />
              <span>رتبيلي يومي ♡</span>
            </button>
          </div>
        </header>

        {/* Gentle Toast Feedback */}
        {toast && (
          <div className="px-4 lg:px-8 pt-3">
            <div
              role="status"
              className="max-w-5xl mx-auto px-4 py-3 rounded-2xl bg-white dark:bg-[#211B2D] border border-[#E6D9EE] dark:border-[#3D3150] text-sm text-[#352940] dark:text-[#EFE8F6] shadow-sm flex items-center justify-between gap-3"
            >
              <span>{toast.message}</span>
            </div>
          </div>
        )}

        {/* Active Page Viewport */}
        <main className="flex-1 px-4 lg:px-8 py-5 lg:py-7 max-w-6xl w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Mobile Fixed Bottom Navigation (<= 15% height, 44px+ hitboxes) */}
      <nav
        aria-label="التنقل السريع للهاتف"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 h-16 bg-white/95 dark:bg-[#1B1624]/95 backdrop-blur-md border-t border-[#EAE2F0] dark:border-[#2E253B] grid grid-cols-5 items-center"
      >
        {MOBILE_PRIMARY_TABS.map((tabId) => {
          const item = NAV_ITEMS.find((n) => n.id === tabId)!;
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                isActive
                  ? 'text-[#9D5C8A] dark:text-[#E5B2D6]'
                  : 'text-[#6E5E7C] dark:text-[#A99BB8]'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-[64px]">{item.label}</span>
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
            !MOBILE_PRIMARY_TABS.includes(activeSection)
              ? 'text-[#9D5C8A] dark:text-[#E5B2D6]'
              : 'text-[#6E5E7C] dark:text-[#A99BB8]'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span>المزيد</span>
        </button>
      </nav>

      {/* Mobile Bottom Sheet Drawer for All 13 Sections */}
      {mobileDrawerOpen && (
        <div
          className="lg:hidden fixed inset-0 z-40 bg-black/45 backdrop-blur-xs flex items-end"
          onClick={() => setMobileDrawerOpen(false)}
        >
          <div
            className="w-full max-h-[82vh] overflow-y-auto rounded-t-3xl bg-white dark:bg-[#1E1828] border-t border-[#EAE2F0] dark:border-[#342B44] p-5 pb-8"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-10 h-1.5 bg-[#DFD3E8] dark:bg-[#3F3452] rounded-full mx-auto mb-4" />
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-bold text-base text-[#2A2133] dark:text-[#F4EFF8]">
                أقسام عالمكِ الصغير ♡
              </h2>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                aria-label="إغلاق القائمة"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#6E5E7C] dark:text-[#B4A6C2]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`flex items-center gap-2.5 px-3.5 py-3 rounded-2xl text-sm font-medium min-h-[48px] border transition-colors ${
                      isActive
                        ? 'bg-[#F3E9F7] border-[#D9BFE3] text-[#7E4470] dark:bg-[#2E223D] dark:border-[#533D6E] dark:text-[#E5B2D6]'
                        : 'bg-[#FAF7FB] border-[#EAE2F0] text-[#4C3F58] dark:bg-[#251F31] dark:border-[#342B44] dark:text-[#D5C9E2]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
