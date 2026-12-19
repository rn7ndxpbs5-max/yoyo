import { AppState, ChatActionProposal, PrivateDataState } from '../types/yoyo';
import { formatTime12Arabic, getDayOfWeekFromKey, getTodayKey } from '../utils/timeUtils';

export interface AssistantResponse {
  text: string;
  source: 'gemini' | 'local';
  actions?: ChatActionProposal[];
}

function buildLocalRuleBasedReply(
  userText: string,
  state: AppState,
  privateData: PrivateDataState
): AssistantResponse {
  const q = userText.trim();
  const today = getTodayKey();
  const dow = getDayOfWeekFromKey(today);
  const todayLessons = state.lessons.filter((l) => l.dayOfWeek === dow);
  const todaySessions = state.studySessions.filter((s) => s.date === today);
  const pendingHw = state.homework.filter((h) => h.status !== 'done');
  const latestMood = [...state.moodLogs].reverse().find((m) => m.date === today && !m.skipped);

  // 1. Low energy / can't study
  if (
    q.includes('طاقة') ||
    q.includes('تعب') ||
    q.includes('مش هقدر') ||
    q.includes('مش قادرة') ||
    q.includes('مرهقة') ||
    q.includes('مجهدة')
  ) {
    return {
      source: 'local',
      text: `سلامتكِ من التعب يا يويو ♡ مفيش أي مشكلة خالص لو مش قادرة تذاكري دلوقتي. جسمكِ وعقلكِ ليهم حق يرتاحوا${privateData.periodModeActive ? '، وخاصة إنكِ في وضع الراحة دلوقتي' : ''}. ممكن ناخد استراحة 20 دقيقة أو نكتفي بمهمة واحدة خفيفة 25 دقيقة بس وننقل الباقي لبكرة بهدوء.`,
      actions: [
        {
          id: `act-${Date.now()}-1`,
          label: 'تخفيف خطة اليوم الآن',
          type: 'replan_light',
        },
        {
          id: `act-${Date.now()}-2`,
          label: 'إضافة استراحة 20 دقيقة',
          type: 'add_break',
          payload: { title: 'استراحة هادئة ومشروب دافئ', durationMinutes: 20, sessionType: 'break' },
        },
      ],
    };
  }

  // 2. Late to lesson / missed something
  if (q.includes('اتأخرت') || q.includes('فاتني') || q.includes('ضاع') || q.includes('ملحقتش')) {
    return {
      source: 'local',
      text: 'ولا يهمكِ يا جميلة، التأخير بيحصل عادي ومش آخر الدنيا ♡ ركزي في الحصة أو المهمة الجاية بس، وبلاش تضغطي على نفسكِ بتعويض كل حاجة في نفس الساعة. نقدر نرتب باقي اليوم على الهادي من غير أي توتر.',
      actions: [
        {
          id: `act-${Date.now()}-late`,
          label: 'إعادة ترتيب باقي اليوم بهدوء',
          type: 'replan_light',
        },
      ],
    };
  }

  // 3. Wants to go out / take 2 hours off
  if (q.includes('أخرج') || q.includes('خروجة') || q.includes('ساعتين') || q.includes('راحة')) {
    const lessonsText =
      todayLessons.length > 0
        ? `عندكِ النهارده ${todayLessons.map((l) => `${l.title} (${formatTime12Arabic(l.startTime)})`).join('، ')}.`
        : 'النهارده مفيش حصص ثابتة في الجدول.';
    return {
      source: 'local',
      text: `حقكِ تفصلي وتنبسطي يا يويو! ${lessonsText} اختاري ساعتين فاضيين بعيد عن مواعيد الدروس، ولما ترجعي نكتفي بجلسة واحدة خفيفة عشان يومكِ يفضل متوازن ومبهج ♡`,
      actions: [
        {
          id: `act-${Date.now()}-break`,
          label: 'إضافة وقت راحة وخروج للجدول',
          type: 'add_break',
          payload: { title: 'وقت شخصي وخروجة لطيفة', durationMinutes: 120, sessionType: 'break' },
        },
      ],
    };
  }

  // 4. Specific subject mentioned (physics, biology, chemistry, arabic, english, french)
  const matchedSubject = state.subjects.find(
    (s) =>
      q.includes(s.name) ||
      (s.id === 'bio' && q.includes('أحياء')) ||
      (s.id === 'phy' && q.includes('فيزياء')) ||
      (s.id === 'chem' && q.includes('كيمياء')) ||
      (s.id === 'arab' && q.includes('عربي')) ||
      (s.id === 'eng' && q.includes('إنجليزي')) ||
      (s.id === 'fre' && q.includes('فرنساوي'))
  );

  if (matchedSubject) {
    const isHomework = q.includes('واجب');
    const isExam = q.includes('امتحان');
    return {
      source: 'local',
      text: isHomework
        ? `أكيد! خلينا نضيف واجب ${matchedSubject.name} في قائمة النهارده، ونحطله جلسة تركيز مناسبة لطاقتكِ (${state.preferences.preferredFocusMinutes} دقيقة) عشان تخلصيه وتطمني ♡`
        : isExam
        ? `ممتاز إنكِ بتستعدي بدري! نقدر نعمل دلوقتي جلسة مراجعة وحل أسئلة لـ ${matchedSubject.name} مع التركيز على أهم الأخطاء السابقة.`
        : `حلو جدًا، ${matchedSubject.name} محتاجة جلسة مركزة هادية. تحبي نضيفلكِ جلسة ${state.preferences.preferredFocusMinutes} دقيقة في ${matchedSubject.name} في أقرب وقت فاضي النهارده؟`,
      actions: [
        {
          id: `act-${Date.now()}-subj`,
          label: isHomework ? `إضافة جلسة لواجب ${matchedSubject.name}` : `إضافة جلسة مذاكرة ${matchedSubject.name}`,
          type: 'add_study_session',
          payload: {
            subjectId: matchedSubject.id,
            title: isHomework ? `حل واجب ${matchedSubject.name}` : `مراجعة ومذاكرة ${matchedSubject.name}`,
            durationMinutes: state.preferences.preferredFocusMinutes,
            sessionType: isExam ? 'practice' : 'focused',
          },
        },
      ],
    };
  }

  // 5. Upcoming exam or "don't know where to start"
  if (q.includes('ابدأ') || q.includes('أبدأ') || q.includes('امتحان') || q.includes('تايهة') || q.includes('خطة')) {
    const topExam = [...state.exams].sort((a, b) => a.dateTime.localeCompare(b.dateTime))[0];
    const topHw = pendingHw[0];
    const suggestion = topExam
      ? `أول حاجة نطمن عليها هي امتحان "${topExam.title}"`
      : topHw
      ? `أبسط بداية دلوقتي هي واجب "${topHw.title}"`
      : 'أبسط بداية هي 25 دقيقة في مادة واحدة بتحبيها عشان تاخدي دفعة هدوء';

    return {
      source: 'local',
      text: `لما تحسي إنكِ مش عارفة تبدأي منين، القاعدة الذهبية هي: خطوة واحدة صغيرة بس ♡ ${suggestion}. ومش لازم نخلص كل حاجة النهارده. تحبي أرتبلكِ اليوم كله بناءً على جدولكِ وطاقتكِ؟`,
      actions: [
        {
          id: `act-${Date.now()}-plan`,
          label: 'رتبيلي يومي دلوقتي ♡',
          type: 'replan_light',
        },
      ],
    };
  }

  // 6. Summary of today
  if (q.includes('ملخص') || q.includes('إنجاز') || q.includes('عملت إيه')) {
    const doneSessions = todaySessions.filter((s) => s.status === 'completed').length;
    const doneHw = state.homework.filter((h) => h.status === 'done').length;
    return {
      source: 'local',
      text: `النهارده عندكِ ${todayLessons.length} حصص في الجدول، وخلصتي ${doneSessions} جلسة مذاكرة لحد دلوقتي، وإجمالي الواجبات المكتملة ${doneHw}. ${latestMood ? `طاقتكِ المسجلة النهارده ${latestMood.energy}/5.` : ''} أي خطوة عملتيها تستحق التقدير ♡`,
    };
  }

  // Default gentle conversation
  return {
    source: 'local',
    text: `أنا سامعاكِ يا يويو ♡ عندكِ النهارده ${todayLessons.length} حصص و ${pendingHw.length} واجبات منتظرة. لو حابة نبدأ بترتيب اليوم، أو عندكِ مادة معينة عايزة تذاكريها، أو حتى محتاجة تاخدي بريك، قوليلي وأنا هجهزلكِ كل حاجة.`,
    actions: [
      {
        id: `act-${Date.now()}-default`,
        label: 'رتبيلي يومي ♡',
        type: 'replan_light',
      },
    ],
  };
}

export async function askYoyoAssistant(
  userText: string,
  state: AppState,
  privateData: PrivateDataState
): Promise<AssistantResponse> {
  const today = getTodayKey();
  const dow = getDayOfWeekFromKey(today);
  const now = new Date();

  const todayLessons = state.lessons
    .filter((l) => l.dayOfWeek === dow)
    .map((l) => ({ title: l.title, startTime: l.startTime, endTime: l.endTime }));

  const todaySessions = state.studySessions
    .filter((s) => s.date === today)
    .map((s) => ({ title: s.title, status: s.status, durationMinutes: s.durationMinutes }));

  const pendingHomework = state.homework
    .filter((h) => h.status !== 'done')
    .slice(0, 6)
    .map((h) => ({
      title: h.title,
      subjectName: state.subjects.find((s) => s.id === h.subjectId)?.name || '',
      dueDate: h.dueDate,
      priority: h.priority,
    }));

  const upcomingExams = state.exams.slice(0, 4).map((e) => ({
    title: e.title,
    subjectName: state.subjects.find((s) => s.id === e.subjectId)?.name || '',
    dateTime: e.dateTime,
  }));

  const latestMood = [...state.moodLogs].reverse().find((m) => m.date === today && !m.skipped);

  // Respect explicit privacy setting: NEVER include period data or private notes in external AI call
  const payload = {
    message: userText,
    history: state.chatMessages.slice(-6).map((m) => ({ role: m.role, text: m.text })),
    context: state.preferences.allowAIContextSharing
      ? {
          todayDate: today,
          currentTime: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
          energy: latestMood?.energy,
          mood: latestMood?.mood,
          encouragementStyle: state.preferences.encouragementStyle,
          todayLessons,
          todaySessions,
          pendingHomework,
          upcomingExams,
        }
      : {
          todayDate: today,
          todayLessons,
        },
  };

  try {
    const res = await fetch('/api/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        source: string;
        reply?: string;
        suggestedActions?: Array<{
          label: string;
          type: 'replan_light' | 'add_study_session' | 'add_break' | 'add_homework';
          title?: string;
          durationMinutes?: number;
          subjectHint?: string;
        }>;
      };

      if (data.source === 'gemini' && data.reply) {
        const actions: ChatActionProposal[] = (data.suggestedActions || []).map((a, idx) => {
          const matchedSubj = a.subjectHint
            ? state.subjects.find((s) => a.subjectHint && s.name.includes(a.subjectHint))
            : undefined;
          return {
            id: `gem-act-${Date.now()}-${idx}`,
            label: a.label,
            type: a.type,
            payload: {
              subjectId: matchedSubj?.id,
              title: a.title || a.label,
              durationMinutes: a.durationMinutes || state.preferences.preferredFocusMinutes,
              sessionType: a.type === 'add_break' ? 'break' : 'focused',
            },
          };
        });
        return {
          source: 'gemini',
          text: data.reply,
          actions,
        };
      }
    }
  } catch {
    // Fall back cleanly to deterministic local rules engine
  }

  return buildLocalRuleBasedReply(userText, state, privateData);
}
