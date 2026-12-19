import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const app = express();

app.use(express.json({ limit: '2mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

app.get('/api/health', (_req, res) => {
  const aiClient = getGeminiClient();
  res.json({
    ok: true,
    aiAvailable: Boolean(aiClient),
  });
});

interface AssistantRequestBody {
  message: string;
  history?: Array<{ role: 'user' | 'assistant'; text: string }>;
  context?: {
    todayDate?: string;
    currentTime?: string;
    energy?: number;
    mood?: string;
    encouragementStyle?: string;
    todayLessons?: Array<{ title: string; startTime: string; endTime: string }>;
    todaySessions?: Array<{ title: string; status: string; durationMinutes: number }>;
    pendingHomework?: Array<{ title: string; subjectName: string; dueDate: string; priority: string }>;
    upcomingExams?: Array<{ title: string; subjectName: string; dateTime: string }>;
  };
}

app.post('/api/assistant', async (req, res) => {
  const body = (req.body || {}) as AssistantRequestBody;
  const userMessage = typeof body.message === 'string' ? body.message.trim() : '';

  if (!userMessage) {
    res.status(400).json({ error: 'الرسالة مطلوبة.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.json({
      source: 'local_fallback_required',
      reason: 'GEMINI_API_KEY_NOT_CONFIGURED',
    });
    return;
  }

  try {
    const contextSummary = body.context
      ? JSON.stringify(body.context)
      : 'لا توجد بيانات سياق مرفقة بناءً على تفضيلات الخصوصية.';

    const recentHistory = (body.history || [])
      .slice(-6)
      .map((m) => `${m.role === 'user' ? 'يويو' : 'المساعدة'}: ${m.text}`)
      .join('\n');

    const systemInstruction = `أنتِ المساعدة الشخصية الذكية لتطبيق "يويو هيا ♡" المخصص لطالبة ثانوية عامة مصرية.
شخصيتكِ:
- تتحدثين باللهجة المصرية الطبيعية الدافئة، الودودة، والحنونة دون مبالغة أو كلام تحفيزي مكرر أو تصنّع.
- لا تشعرينها بالذنب أبدًا عند تأجيل أو تفويت أي مهمة.
- تراعين الطاقة والحالة المزاجية والنوم، وتقترحين خططًا واقعية متوازنة بين الدراسة والراحة.
- تحافظين على مواعيد الدروس الثابتة ولا تقترحين تغييرها تلقائيًا.
- لا تقدمين أحكامًا دينية أو تشخيصات طبية.
- أجيبي بإيجاز عملي ولطيف (3 إلى 6 جمل تقريبًا)، مع اقتراح إجراءات عملية إن أمكن.`;

    const promptInput = `سياق اليوم الحالي:
${contextSummary}

آخر الرسائل:
${recentHistory || 'بداية المحادثة'}

رسالة يويو الآن:
${userMessage}

أرجعي الرد بصيغة JSON يحتوي على:
- reply: الرد باللهجة المصرية الطبيعية
- suggestedActions: مصفوفة (0 إلى 2 إجراء) كل إجراء يحتوي على label (عنوان قصير للزر بالعربي)، type (واحد من: "replan_light" | "add_study_session" | "add_break" | "add_homework")، و durationMinutes (رقم اختياري) و title (عنوان قصير للنشاط الاختياري) و subjectHint (اسم المادة إن وجد).`;

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: promptInput,
      system_instruction: systemInstruction,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            reply: { type: 'string' },
            suggestedActions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  type: {
                    type: 'string',
                    enum: ['replan_light', 'add_study_session', 'add_break', 'add_homework'],
                  },
                  title: { type: 'string' },
                  durationMinutes: { type: 'number' },
                  subjectHint: { type: 'string' },
                },
                required: ['label', 'type'],
              },
            },
          },
          required: ['reply', 'suggestedActions'],
        },
      },
    });

    const rawText = interaction.output_text?.trim() || '';
    if (!rawText) {
      res.status(502).json({ error: 'لم يصل رد من المساعد الذكي.' });
      return;
    }

    const parsed = JSON.parse(rawText) as {
      reply: string;
      suggestedActions?: Array<{
        label: string;
        type: 'replan_light' | 'add_study_session' | 'add_break' | 'add_homework';
        title?: string;
        durationMinutes?: number;
        subjectHint?: string;
      }>;
    };

    res.json({
      source: 'gemini',
      reply: parsed.reply,
      suggestedActions: parsed.suggestedActions || [],
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini API error';
    console.error('Gemini assistant error:', message);
    res.status(502).json({
      error: 'تعذر الاتصال بالمساعد الذكي حاليًا.',
      details: message,
      fallbackRecommended: true,
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Yoyo Haya server running on http://localhost:${PORT}`);
  });
}

startServer();
