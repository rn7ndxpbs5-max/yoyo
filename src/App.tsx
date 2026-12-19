import { useState } from 'react';
import { AssistantView } from './components/AssistantView';
import { ExamsHomeworkView } from './components/ExamsHomeworkView';
import { HomeDashboard } from './components/HomeDashboard';
import { LayoutShell } from './components/LayoutShell';
import { MemoriesView } from './components/MemoriesView';
import { MyLifeView } from './components/MyLifeView';
import { OutfitBagView } from './components/OutfitBagView';
import { PrayerPeriodView } from './components/PrayerPeriodView';
import { SelfCareView } from './components/SelfCareView';
import { SettingsView } from './components/SettingsView';
import { StatsView } from './components/StatsView';
import { StudyPlannerView } from './components/StudyPlannerView';
import { SubjectsView } from './components/SubjectsView';
import { WeeklyScheduleView } from './components/WeeklyScheduleView';
import { useYoyoStore } from './hooks/useYoyoStore';
import { ChatActionProposal, NavSection } from './types/yoyo';
import { getTodayKey, minutesToTime } from './utils/timeUtils';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('home');
  const {
    state,
    setState,
    privateData,
    setPrivateData,
    privateUnlocked,
    toast,
    showToast,
    toggleTheme,
    organizeMyDay,
    startStudySession,
    completeStudySession,
    postponeStudySession,
    togglePeriodMode,
    verifyPrivatePin,
    setPrivatePin,
    restoreOriginalLessons,
    clearEverything,
  } = useYoyoStore();

  const handleAssistantAction = (messageId: string, action: ChatActionProposal) => {
    const today = getTodayKey();
    if (action.type === 'replan_light') {
      organizeMyDay({ dateKey: today, forceLight: true });
    } else if (action.type === 'add_study_session' || action.type === 'add_break') {
      const now = new Date();
      const startMins = Math.ceil((now.getHours() * 60 + now.getMinutes() + 10) / 15) * 15;
      const duration = action.payload?.durationMinutes || (action.type === 'add_break' ? 15 : 45);
      const startTime = minutesToTime(startMins);
      const endTime = minutesToTime(startMins + duration);

      setState((prev) => ({
        ...prev,
        studySessions: [
          ...prev.studySessions,
          {
            id: `ai-sess-${Date.now()}`,
            date: today,
            subjectId: action.payload?.subjectId,
            title: action.payload?.title || action.label,
            type: action.payload?.sessionType || (action.type === 'add_break' ? 'break' : 'focused'),
            startTime,
            endTime,
            durationMinutes: duration,
            status: 'pending',
          },
        ],
      }));
      showToast(`تمت إضافة "${action.payload?.title || action.label}" لجدول اليوم ♡`, 'success');
    } else if (action.type === 'add_homework') {
      setState((prev) => ({
        ...prev,
        homework: [
          {
            id: `ai-hw-${Date.now()}`,
            title: action.payload?.title || action.label,
            subjectId: action.payload?.subjectId || prev.subjects[0]?.id || 'bio',
            dueDate: today,
            priority: 'medium',
            status: 'todo',
            createdAt: new Date().toISOString(),
          },
          ...prev.homework,
        ],
      }));
      showToast('تمت إضافة الواجب لقائمة الواجبات ♡', 'success');
    }

    setState((prev) => ({
      ...prev,
      chatMessages: prev.chatMessages.map((m) =>
        m.id === messageId
          ? {
              ...m,
              actions: m.actions?.map((a) =>
                a.id === action.id ? { ...a, applied: true } : a
              ),
            }
          : m
      ),
    }));
  };

  return (
    <LayoutShell
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      theme={state.theme}
      onToggleTheme={toggleTheme}
      onOrganizeDay={() => organizeMyDay()}
      periodModeActive={privateData.periodModeActive}
      toast={toast}
    >
      {activeSection === 'home' && (
        <HomeDashboard
          state={state}
          privateData={privateData}
          onOrganizeDay={() => organizeMyDay()}
          onStartSession={startStudySession}
          onCompleteSession={completeStudySession}
          onPostponeSession={(s) => postponeStudySession(s, 'postponed')}
          onSaveMood={(entry) => {
            setState((prev) => ({
              ...prev,
              moodLogs: [
                ...prev.moodLogs,
                {
                  ...entry,
                  id: `mood-${Date.now()}`,
                  timestamp: new Date().toISOString(),
                },
              ],
            }));
            if (entry.skipped) {
              showToast('ولا يهمكِ، تقدري تسجلي حالتكِ في أي وقت تحبيه ♡', 'info');
            } else {
              organizeMyDay({ energyOverride: entry.energy });
            }
          }}
          onNavigate={setActiveSection}
        />
      )}

      {activeSection === 'schedule' && (
        <WeeklyScheduleView
          lessons={state.lessons}
          subjects={state.subjects}
          onAddLesson={(lesson) => {
            setState((prev) => ({
              ...prev,
              lessons: [...prev.lessons, { ...lesson, id: `les-${Date.now()}` }],
            }));
            showToast('تمت إضافة الموعد لجدول الأسبوع ♡', 'success');
          }}
          onUpdateLesson={(updated) => {
            setState((prev) => ({
              ...prev,
              lessons: prev.lessons.map((l) => (l.id === updated.id ? updated : l)),
            }));
            showToast('تم تحديث الموعد ♡', 'info');
          }}
          onDeleteLesson={(id) => {
            setState((prev) => ({
              ...prev,
              lessons: prev.lessons.filter((l) => l.id !== id),
            }));
            showToast('تم حذف الموعد من الجدول.', 'info');
          }}
          onRestoreDefaults={restoreOriginalLessons}
        />
      )}

      {activeSection === 'study' && (
        <StudyPlannerView
          state={state}
          privateData={privateData}
          onOrganizeDay={organizeMyDay}
          onAddSession={(session) => {
            setState((prev) => ({
              ...prev,
              studySessions: [...prev.studySessions, { ...session, id: `sess-${Date.now()}` }],
            }));
            showToast('تمت إضافة الجلسة لخطتكِ ♡', 'success');
          }}
          onStartSession={startStudySession}
          onCompleteSession={completeStudySession}
          onPostponeSession={postponeStudySession}
          onDeleteSession={(id) => {
            setState((prev) => ({
              ...prev,
              studySessions: prev.studySessions.filter((s) => s.id !== id),
            }));
          }}
        />
      )}

      {activeSection === 'subjects' && (
        <SubjectsView
          subjects={state.subjects}
          homework={state.homework}
          onUpdateSubject={(updated) => {
            setState((prev) => ({
              ...prev,
              subjects: prev.subjects.map((s) => (s.id === updated.id ? updated : s)),
            }));
          }}
          onAddSubject={(name) => {
            const palette = ['#8C6BB1', '#C27494', '#5C7FA3', '#7C9A82', '#B58463'];
            setState((prev) => ({
              ...prev,
              subjects: [
                ...prev.subjects,
                {
                  id: `subj-${Date.now()}`,
                  name,
                  color: palette[prev.subjects.length % palette.length],
                  understandingLevel: 3,
                  lessons: [],
                  notes: '',
                  mistakes: [],
                  bagEssentials: [`ملزمة ${name}`, `كشكول ${name}`],
                },
              ],
            }));
            showToast(`تمت إضافة مادة "${name}" ♡`, 'success');
          }}
          onCreateMistakeReviewSession={(subject) => {
            const today = getTodayKey();
            setState((prev) => ({
              ...prev,
              studySessions: [
                ...prev.studySessions,
                {
                  id: `mis-rev-${Date.now()}`,
                  date: today,
                  subjectId: subject.id,
                  title: `مراجعة أخطاء ${subject.name}`,
                  type: 'mistakes_review',
                  startTime: '17:00',
                  endTime: '17:40',
                  durationMinutes: 40,
                  status: 'pending',
                },
              ],
            }));
            showToast(`تمت إضافة جلسة مراجعة أخطاء ${subject.name} لليوم ♡`, 'success');
            setActiveSection('study');
          }}
        />
      )}

      {activeSection === 'exams' && (
        <ExamsHomeworkView
          subjects={state.subjects}
          exams={state.exams}
          homework={state.homework}
          onAddExam={(exam) => {
            setState((prev) => ({
              ...prev,
              exams: [...prev.exams, { ...exam, id: `ex-${Date.now()}` }],
            }));
            showToast('تمت إضافة الامتحان ♡', 'success');
          }}
          onUpdateExam={(updated) => {
            setState((prev) => ({
              ...prev,
              exams: prev.exams.map((e) => (e.id === updated.id ? updated : e)),
            }));
          }}
          onDeleteExam={(id) => {
            setState((prev) => ({
              ...prev,
              exams: prev.exams.filter((e) => e.id !== id),
            }));
          }}
          onCreatePreExamPlan={(exam) => {
            const today = getTodayKey();
            const subj = state.subjects.find((s) => s.id === exam.subjectId);
            setState((prev) => ({
              ...prev,
              studySessions: [
                ...prev.studySessions,
                {
                  id: `pre-ex-${Date.now()}`,
                  date: today,
                  subjectId: exam.subjectId,
                  linkedExamId: exam.id,
                  title: `خطة مراجعة امتحان ${subj?.name || ''}: ${exam.title}`,
                  type: 'practice',
                  startTime: '18:00',
                  endTime: '18:50',
                  durationMinutes: 50,
                  status: 'pending',
                },
              ],
            }));
            showToast(`تم تجهيز جلسة مراجعة لامتحان ${exam.title} ♡`, 'success');
            setActiveSection('study');
          }}
          onAddHomework={(hw) => {
            setState((prev) => ({
              ...prev,
              homework: [
                { ...hw, id: `hw-${Date.now()}`, createdAt: new Date().toISOString() },
                ...prev.homework,
              ],
            }));
            showToast('تمت إضافة الواجب ويمكن إدراجه في خطة المذاكرة ♡', 'success');
          }}
          onUpdateHomework={(updated) => {
            setState((prev) => ({
              ...prev,
              homework: prev.homework.map((h) => (h.id === updated.id ? updated : h)),
            }));
          }}
          onDeleteHomework={(id) => {
            setState((prev) => ({
              ...prev,
              homework: prev.homework.filter((h) => h.id !== id),
            }));
          }}
        />
      )}

      {activeSection === 'prayer' && (
        <PrayerPeriodView
          prayerLogs={state.prayerLogs}
          privateData={privateData}
          privateUnlocked={privateUnlocked}
          onUnlockWithPin={verifyPrivatePin}
          onUpdateDayPrayers={(date, prayers) => {
            setState((prev) => ({
              ...prev,
              prayerLogs: { ...prev.prayerLogs, [date]: prayers },
            }));
          }}
          onTogglePeriodMode={togglePeriodMode}
          onUpdateCycles={(cycles) => {
            setPrivateData((prev) => ({ ...prev, cycles }));
          }}
        />
      )}

      {activeSection === 'selfcare' && (
        <SelfCareView
          tasks={state.selfCareTasks}
          habitsLogs={state.habitsLogs}
          onToggleTask={(id) => {
            setState((prev) => ({
              ...prev,
              selfCareTasks: prev.selfCareTasks.map((t) =>
                t.id === id ? { ...t, done: !t.done } : t
              ),
            }));
          }}
          onAddTask={(period, label) => {
            setState((prev) => ({
              ...prev,
              selfCareTasks: [
                ...prev.selfCareTasks,
                { id: `sc-${Date.now()}`, period, label, done: false },
              ],
            }));
          }}
          onDeleteTask={(id) => {
            setState((prev) => ({
              ...prev,
              selfCareTasks: prev.selfCareTasks.filter((t) => t.id !== id),
            }));
          }}
          onUpdateHabits={(date, log) => {
            setState((prev) => ({
              ...prev,
              habitsLogs: { ...prev.habitsLogs, [date]: log },
            }));
          }}
        />
      )}

      {activeSection === 'outfit' && (
        <OutfitBagView
          state={state}
          onAddOutfit={(outfit) => {
            setState((prev) => ({
              ...prev,
              outfits: [{ ...outfit, id: `out-${Date.now()}` }, ...prev.outfits],
            }));
            showToast('تم حفظ التنسيق في دولابكِ ♡', 'success');
          }}
          onUpdateOutfit={(updated) => {
            setState((prev) => ({
              ...prev,
              outfits: prev.outfits.map((o) => (o.id === updated.id ? updated : o)),
            }));
          }}
          onDeleteOutfit={(id) => {
            setState((prev) => ({
              ...prev,
              outfits: prev.outfits.filter((o) => o.id !== id),
            }));
          }}
          onUpdateBagItems={(bagItems) => {
            setState((prev) => ({ ...prev, bagItems }));
          }}
          onUpdateCustomBagLists={(customBagLists) => {
            setState((prev) => ({ ...prev, customBagLists }));
            showToast('تم تحديث قوائم الشنطة ♡', 'info');
          }}
          onUpdateWeatherPrefs={(patch) => {
            setState((prev) => ({
              ...prev,
              preferences: { ...prev.preferences, ...patch },
            }));
          }}
        />
      )}

      {activeSection === 'life' && (
        <MyLifeView
          activities={state.lifeActivities}
          shoppingList={state.shoppingList}
          expenses={state.expenses}
          onAddActivity={(item) => {
            setState((prev) => ({
              ...prev,
              lifeActivities: [{ ...item, id: `life-${Date.now()}` }, ...prev.lifeActivities],
            }));
          }}
          onToggleActivity={(id) => {
            setState((prev) => ({
              ...prev,
              lifeActivities: prev.lifeActivities.map((a) =>
                a.id === id ? { ...a, done: !a.done } : a
              ),
            }));
          }}
          onDeleteActivity={(id) => {
            setState((prev) => ({
              ...prev,
              lifeActivities: prev.lifeActivities.filter((a) => a.id !== id),
            }));
          }}
          onAddShopping={(name) => {
            setState((prev) => ({
              ...prev,
              shoppingList: [
                { id: `shop-${Date.now()}`, name, bought: false },
                ...prev.shoppingList,
              ],
            }));
          }}
          onToggleShopping={(id) => {
            setState((prev) => ({
              ...prev,
              shoppingList: prev.shoppingList.map((s) =>
                s.id === id ? { ...s, bought: !s.bought } : s
              ),
            }));
          }}
          onDeleteShopping={(id) => {
            setState((prev) => ({
              ...prev,
              shoppingList: prev.shoppingList.filter((s) => s.id !== id),
            }));
          }}
          onAddExpense={(exp) => {
            setState((prev) => ({
              ...prev,
              expenses: [{ ...exp, id: `exp-${Date.now()}` }, ...prev.expenses],
            }));
            showToast('تم تسجيل المصروف ♡', 'info');
          }}
          onDeleteExpense={(id) => {
            setState((prev) => ({
              ...prev,
              expenses: prev.expenses.filter((e) => e.id !== id),
            }));
          }}
        />
      )}

      {activeSection === 'memories' && (
        <MemoriesView
          memories={state.memories}
          onAddMemory={(entry) => {
            setState((prev) => ({
              ...prev,
              memories: [
                {
                  ...entry,
                  id: `mem-${Date.now()}`,
                  createdAt: new Date().toISOString(),
                },
                ...prev.memories,
              ],
            }));
            showToast('تم حفظ الذكرى الجميلة في ألبومكِ ♡', 'success');
          }}
          onDeleteMemory={(id) => {
            setState((prev) => ({
              ...prev,
              memories: prev.memories.filter((m) => m.id !== id),
            }));
          }}
        />
      )}

      {activeSection === 'assistant' && (
        <AssistantView
          state={state}
          privateData={privateData}
          onAddMessages={(msgs) => {
            setState((prev) => ({
              ...prev,
              chatMessages: [...prev.chatMessages, ...msgs],
            }));
          }}
          onExecuteAction={handleAssistantAction}
          onToggleAIContextSharing={(allow) => {
            setState((prev) => ({
              ...prev,
              preferences: { ...prev.preferences, allowAIContextSharing: allow },
            }));
          }}
        />
      )}

      {activeSection === 'stats' && <StatsView state={state} />}

      {activeSection === 'settings' && (
        <SettingsView
          state={state}
          privateData={privateData}
          onUpdatePreferences={(patch) => {
            setState((prev) => ({
              ...prev,
              preferences: { ...prev.preferences, ...patch },
            }));
          }}
          onUpdateReminders={(patch) => {
            setState((prev) => ({
              ...prev,
              reminders: { ...prev.reminders, ...patch },
            }));
          }}
          onSetPin={setPrivatePin}
          onImportBackup={(importedApp, importedPrivate) => {
            setState(importedApp);
            if (importedPrivate) setPrivateData(importedPrivate);
          }}
          onClearAll={clearEverything}
          onNotifyToast={(msg) => showToast(msg, 'info')}
        />
      )}
    </LayoutShell>
  );
}
