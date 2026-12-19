import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_TEXT = 'gemini-helium';

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function safeParseJson<T>(raw: string | undefined): T | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  const cleaned = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```$/i, '')
    .trim();
  try {
    return JSON.parse(cleaned) as T;
  } catch {
    return null;
  }
}

function handleAiError(res: Response, err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return res.status(403).json({
      ok: false,
      error: 'مفتاح الذكاء الاصطناعي غير صالح أو غير مفعّل. يرجى التحقق منه في إعدادات الأسرار.',
    });
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return res.status(429).json({
      ok: false,
      error: 'تم تجاوز حد الطلبات المؤقت لخدمة الذكاء الاصطناعي. حاول بعد لحظات.',
    });
  }
  return res.status(502).json({
    ok: false,
    error: 'تعذّر الاتصال بخدمة الذكاء الاصطناعي حالياً. يرجى المحاولة مرة أخرى.',
  });
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'observatory-v11',
      aiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
      timestamp: new Date().toISOString(),
    });
  });

  // 1) AI Trap Tutor: Easier explanation + 10-second Qiyas shortcut + new similar question
  app.post('/api/ai/trap-tutor', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        ok: false,
        error: 'خدمة المعلم الذكي غير مهيأة حالياً. تأكد من إعداد GEMINI_API_KEY في الخادم.',
      });
    }

    const { prompt, options, correctIndex, studentChoice, trap, skill, explanation } = req.body ?? {};
    if (typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ ok: false, error: 'نص السؤال مطلوب.' });
    }

    const userMessage = `
حلّل السؤال التالي من اختبارات قياس (القدرات/التحصيلي) للطالب الذي أخطأ فيه:
- المهارة: ${String(skill || 'عامة')}
- فخ التسرع: ${String(trap || 'غير محدد')}
- نص السؤال: ${prompt}
- الخيارات: ${JSON.stringify(Array.isArray(options) ? options : [])}
- رقم الإجابة الصحيحة (0-3): ${Number(correctIndex ?? 0)}
- اختيار الطالب: ${studentChoice !== undefined ? String(studentChoice) : 'غير محدد'}
- الشرح المختصر الحالي: ${String(explanation || '')}

قدّم:
1. شرحاً مبسطاً بلهجة تعليمية سعودية راقية وواضحة.
2. اختصار قياس الذهني للحل في 10 ثوانٍ.
3. سؤالاً نظيراً جديداً بنفس الفكرة وبأرقام/أمثلة مختلفة مع 4 خيارات واضحة وإجابة صحيحة (0-3) وشرح.
استخدم صيغة LaTeX بين علامتي $...$ لأي كسور أو أسس أو معادلات رياضية أو كيميائية.
`.trim();

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_TEXT,
        system_instruction:
          'أنت خبير تربوي سعودي متخصص في القدرات العامة والتحصيلي العلمي (قياس) لطلاب ثانوية الأمير عبدالمجيد الأولى. خاطب الطالب بلطف وتشجيع، واستخدم العربية الفصحى المبسطة مع صيغ LaTeX دقيقة للمعادلات.',
        input: userMessage,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              easyExplanation: { type: 'string' },
              tenSecondShortcut: { type: 'string' },
              trapWarning: { type: 'string' },
              similarQuestion: {
                type: 'object',
                properties: {
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correct: { type: 'integer' },
                  explanation: { type: 'string' },
                },
                required: ['prompt', 'options', 'correct', 'explanation'],
              },
            },
            required: ['easyExplanation', 'tenSecondShortcut', 'trapWarning', 'similarQuestion'],
          },
        },
      });

      const parsed = safeParseJson<{
        easyExplanation: string;
        tenSecondShortcut: string;
        trapWarning: string;
        similarQuestion: {
          prompt: string;
          options: string[];
          correct: number;
          explanation: string;
        };
      }>(interaction.output_text);

      if (!parsed || !parsed.similarQuestion || !Array.isArray(parsed.similarQuestion.options)) {
        return res.status(502).json({ ok: false, error: 'لم يتمكن المعلم الذكي من صياغة الرد بشكل صحيح.' });
      }
      return res.json({ ok: true, data: parsed });
    } catch (err) {
      return handleAiError(res, err);
    }
  });

  // 2) Socratic Hint: First thinking step without revealing the answer
  app.post('/api/ai/socratic-hint', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        ok: false,
        error: 'خدمة التلميح الذكي غير مهيأة حالياً.',
      });
    }

    const { prompt, options, skill, trap } = req.body ?? {};
    if (typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ ok: false, error: 'نص السؤال مطلوب.' });
    }

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_TEXT,
        system_instruction:
          'أنت مدرّب قياس سقراطي. قدّم للطالب تلميحاً قصيراً (جملتين كحد أقصى) يوضح الخطوة الأولى للتفكير فقط دون ذكر الإجابة النهائية أو رقم الخيار الصحيح إطلاقاً. استخدم $...$ لأي معادلة.',
        input: `المهارة: ${String(skill || '')}\nفخ محتمل: ${String(trap || '')}\nالسؤال: ${prompt}\nالخيارات: ${JSON.stringify(Array.isArray(options) ? options : [])}`,
        store: false,
        generation_config: { thinking_level: 'minimal' },
      });

      const hint = interaction.output_text?.trim();
      if (!hint) {
        return res.status(502).json({ ok: false, error: 'تعذّر توليد التلميح.' });
      }
      return res.json({ ok: true, hint });
    } catch (err) {
      return handleAiError(res, err);
    }
  });

  // 3) AI Question Extractor from uploaded image/screenshot (Mufakkir / Collections)
  app.post('/api/ai/extract-question', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        ok: false,
        error: 'خدمة استخراج الأسئلة بالذكاء الاصطناعي غير مهيأة حالياً.',
      });
    }

    const { imageBase64, mimeType } = req.body ?? {};
    if (typeof imageBase64 !== 'string' || !imageBase64.trim()) {
      return res.status(400).json({ ok: false, error: 'يرجى إرفاق صورة السؤال أولاً.' });
    }

    const allowedMimes = ['image/png', 'image/jpeg', 'image/webp'];
    const safeMime = allowedMimes.includes(String(mimeType)) ? String(mimeType) : 'image/jpeg';
    const cleanBase64 = imageBase64.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_TEXT,
        system_instruction:
          'أنت محرّر بنوك أسئلة قياس (القدرات والتحصيلي) متخصص في استخراج الأسئلة بدقة من صور ملازم التجميعات مثل ورقي المفكر. حوّل جميع المعادلات والكسور والأسس إلى صيغة LaTeX داخل $...$، وحافظ على 4 خيارات بالضبط، واقترح فخ التسرع والشرح الدقيق.',
        input: [
          {
            type: 'image',
            mime_type: safeMime,
            data: cleanBase64,
          },
          {
            type: 'text',
            text: 'استخرج السؤال الظاهر في هذه الصورة مع الخيارات الأربعة والإجابة الصحيحة (0 إلى 3) والمهارة ومستوى الصعوبة والفخ المحتمل والشرح العلمي الدقيق.',
          },
        ],
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              track: { type: 'string', enum: ['mufakkir', 'qudurat', 'tahsili'] },
              category: { type: 'string', enum: ['quant', 'verbal', 'math', 'physics', 'chemistry', 'biology'] },
              skill: { type: 'string' },
              difficulty: { type: 'string', enum: ['سهل', 'متوسط', 'متقدم'] },
              prompt: { type: 'string' },
              options: { type: 'array', items: { type: 'string' } },
              correct: { type: 'integer' },
              trap: { type: 'string' },
              explanation: { type: 'string' },
            },
            required: ['track', 'category', 'skill', 'difficulty', 'prompt', 'options', 'correct', 'trap', 'explanation'],
          },
        },
      });

      const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
      if (!parsed) {
        return res.status(502).json({ ok: false, error: 'تعذّر تحليل الصورة. تأكد من وضوح النص والخيارات.' });
      }
      return res.json({ ok: true, question: parsed });
    } catch (err) {
      return handleAiError(res, err);
    }
  });

  // 4) AI Executive Memo for A4 School Performance Report
  app.post('/api/ai/executive-memo', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        ok: false,
        error: 'خدمة الملخص التنفيذي غير مهيأة حالياً.',
      });
    }

    const { kpis, topTraps, classSections, studentSummary } = req.body ?? {};
    const prompt = studentSummary
      ? `اكتب فقرة توجيهية قصيرة ومشجعة (3-4 أسطر) باسم مرصد القدرات والتحصيلي بثانوية الأمير عبدالمجيد الأولى لإرفاقها في بطاقة الطالب:\n${JSON.stringify(studentSummary)}`
      : `اكتب ملخصاً تنفيذياً رسمياً موجهاً لإدارة المدرسة ولجنة تقويم الأداء المدرسي والتميز بناءً على مؤشرات مرصد القدرات والتحصيلي التالية:\nالمؤشرات: ${JSON.stringify(kpis)}\nأكثر الفخاخ تكراراً: ${JSON.stringify(topTraps)}\nأداء الفصول: ${JSON.stringify(classSections)}\nأرجع JSON يتضمن: title, executiveSummary, keyFindings (3 نقاط), recommendedActions (3 توصيات علاجية عملية).`;

    try {
      if (studentSummary) {
        const interaction = await ai.interactions.create({
          model: MODEL_TEXT,
          system_instruction: 'أنت مرشد أكاديمي في مدرسة ثانوية سعودية متميزة. اكتب بالعربية الفصحى الراقية.',
          input: prompt,
          store: false,
          generation_config: { thinking_level: 'low' },
        });
        return res.json({ ok: true, note: interaction.output_text?.trim() || '' });
      }

      const interaction = await ai.interactions.create({
        model: MODEL_TEXT,
        system_instruction:
          'أنت مستشار جودة وتميز مدرسي في وزارة التعليم السعودية. صِغ تقارير رسمية مهنية مبنية بدقة على الأرقام المقدمة دون اختلاق بيانات غير موجودة.',
        input: prompt,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              title: { type: 'string' },
              executiveSummary: { type: 'string' },
              keyFindings: { type: 'array', items: { type: 'string' } },
              recommendedActions: { type: 'array', items: { type: 'string' } },
            },
            required: ['title', 'executiveSummary', 'keyFindings', 'recommendedActions'],
          },
        },
      });
      const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
      if (!parsed) {
        return res.status(502).json({ ok: false, error: 'تعذّر صياغة الملخص التنفيذي.' });
      }
      return res.json({ ok: true, memo: parsed });
    } catch (err) {
      return handleAiError(res, err);
    }
  });

  // 5) AI Target Coach for Weighted Ratio Calculator
  app.post('/api/ai/target-coach', async (req: Request, res: Response) => {
    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        ok: false,
        error: 'خدمة مستشار القبول الجامعي غير مهيأة حالياً.',
      });
    }

    const { currentWeighted, targetWeighted, schoolScore, quduratScore, tahsiliScore, templateName, weakSkills } = req.body ?? {};
    const prompt = `
بيانات الطالب للقبول الجامعي:
- المسار المستهدف: ${String(templateName || 'المسار الصحي/الهندسي')}
- نسبة الثانوية: ${Number(schoolScore ?? 0)}%
- درجة القدرات: ${Number(quduratScore ?? 0)}%
- درجة التحصيلي: ${Number(tahsiliScore ?? 0)}%
- النسبة الموزونة الحالية: ${Number(currentWeighted ?? 0)}%
- النسبة الموزونة المستهدفة: ${Number(targetWeighted ?? 0)}%
- أضعف المهارات المرصودة: ${JSON.stringify(Array.isArray(weakSkills) ? weakSkills : [])}

قدّم خطة أسبوعية واقعية ومختصرة من 4 خطوات عملية لرفع الدرجة المطلوبة في القدرات أو التحصيلي (بما يناسب المسار).
`.trim();

    try {
      const interaction = await ai.interactions.create({
        model: MODEL_TEXT,
        system_instruction:
          'أنت مستشار قبول جامعي وتوجيه أكاديمي للطلاب السعوديين. كن واقعياً، دقيقاً حسابياً، ومحفزاً بدون مبالغة.',
        input: prompt,
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              gapAnalysis: { type: 'string' },
              priorityExam: { type: 'string' },
              weeklyPlan: { type: 'array', items: { type: 'string' } },
              dailyMinutes: { type: 'integer' },
            },
            required: ['gapAnalysis', 'priorityExam', 'weeklyPlan', 'dailyMinutes'],
          },
        },
      });
      const parsed = safeParseJson<Record<string, unknown>>(interaction.output_text);
      if (!parsed) {
        return res.status(502).json({ ok: false, error: 'تعذّر توليد خطة القبول.' });
      }
      return res.json({ ok: true, coach: parsed });
    } catch (err) {
      return handleAiError(res, err);
    }
  });

  // Vite middleware in development, static dist in production
  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Observatory v11 server running on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
