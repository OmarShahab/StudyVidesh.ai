import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const PRIMARY_MODEL = 'gemini-4-hydrogen';
const FALLBACK_MODEL = 'gemini-3.1-flash-lite';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add it in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function buildSystemInstruction(params: {
  agentSystemPrompt: string;
  aboutMePrompt: string;
  preferencesPrompt: string;
  shortlistContext?: string;
}): string {
  const { agentSystemPrompt, aboutMePrompt, preferencesPrompt, shortlistContext } = params;
  const sections = [
    `=== CORE GROUNDING MANDATE ===
You must rely strictly on the facts provided by the applicant in the "ABOUT ME" section below. Do NOT invent, assume, or extrapolate unstated GPA, coursework, internships, publications, test scores, or work experience. If critical information is missing, explicitly ask the user or state the gap clearly.`,
    `=== SYSTEM PROMPT 1: ABOUT ME (APPLICANT BACKGROUND) ===
${aboutMePrompt?.trim() || 'No applicant background provided yet.'}`,
    `=== SYSTEM PROMPT 2: MY PREFERENCES & CONSTRAINTS ===
${preferencesPrompt?.trim() || 'No specific preferences provided yet.'}`,
  ];

  if (shortlistContext?.trim()) {
    sections.push(`=== CURRENT SHORTLISTED PROGRAMS ===\n${shortlistContext.trim()}`);
  }

  sections.push(`=== AGENT ROLE & SYSTEM PROMPT ===\n${agentSystemPrompt?.trim() || ''}`);
  return sections.join('\n\n');
}

function isTransientAvailabilityError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes('503') ||
    msg.includes('500') ||
    msg.includes('UNAVAILABLE') ||
    msg.toLowerCase().includes('high demand')
  );
}

function formatErrorResponse(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('GEMINI_API_KEY is not configured')) {
    return { status: 500, message: raw };
  }
  if (
    raw.includes('API_KEY_INVALID') ||
    raw.includes('PERMISSION_DENIED') ||
    raw.includes('403') ||
    raw.includes('400')
  ) {
    return {
      status: 400,
      message: 'Gemini API key error. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Gemini rate limit reached. Please wait a moment and try again.',
    };
  }
  if (isTransientAvailabilityError(error)) {
    return {
      status: 503,
      message:
        'Gemini is experiencing a temporary spike in demand. Please wait a few seconds and try again.',
    };
  }
  if (raw.includes('PARSE_JSON_ERROR:')) {
    return {
      status: 502,
      message: raw.replace('PARSE_JSON_ERROR:', '').trim(),
    };
  }
  return { status: 500, message: raw || 'Failed to reach Gemini API.' };
}

async function runWithRetryAndFallback<T>(
  fn: (modelName: string, isFallback: boolean) => Promise<T>
): Promise<T> {
  const delays = [800];
  let lastError: unknown;

  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await fn(PRIMARY_MODEL, false);
    } catch (err) {
      lastError = err;
      if (!isTransientAvailabilityError(err) || attempt === delays.length) {
        break;
      }
      await new Promise((r) => setTimeout(r, delays[attempt]));
    }
  }

  if (isTransientAvailabilityError(lastError)) {
    try {
      return await fn(FALLBACK_MODEL, true);
    } catch (fallbackErr) {
      throw fallbackErr;
    }
  }

  throw lastError;
}

function parseModelJson<T>(rawText: string, expected: 'array' | 'object'): T {
  let cleaned = (rawText || '').trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(cleaned);
  } catch {
    throw new Error('PARSE_JSON_ERROR: Model returned an incomplete response. Please try again.');
  }
  if (expected === 'array' && !Array.isArray(parsed)) {
    throw new Error('PARSE_JSON_ERROR: Expected a structured list from model. Please try again.');
  }
  if (expected === 'object' && (!parsed || typeof parsed !== 'object' || Array.isArray(parsed))) {
    throw new Error('PARSE_JSON_ERROR: Expected a structured draft from model. Please try again.');
  }
  return parsed as T;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, hasKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.post('/api/agents/chat', async (req: Request, res: Response) => {
    try {
      const {
        agentSystemPrompt,
        aboutMePrompt,
        preferencesPrompt,
        shortlistContext,
        history = [],
        message,
      } = req.body as {
        agentSystemPrompt?: string;
        aboutMePrompt?: string;
        preferencesPrompt?: string;
        shortlistContext?: string;
        history?: Array<{ role: 'user' | 'model'; content: string }>;
        message?: string;
      };

      if (!message || !message.trim()) {
        res.status(400).json({ error: 'Message is required.' });
        return;
      }

      const ai = getAiClient();
      const systemInstruction = buildSystemInstruction({
        agentSystemPrompt: agentSystemPrompt || '',
        aboutMePrompt: aboutMePrompt || '',
        preferencesPrompt: preferencesPrompt || '',
        shortlistContext,
      });

      const formattedHistory = (Array.isArray(history) ? history : [])
        .slice(-24)
        .filter((m) => m && (m.role === 'user' || m.role === 'model') && typeof m.content === 'string' && m.content.trim())
        .map((m) => ({
          role: m.role,
          parts: [{ text: m.content }],
        }));

      const reply = await runWithRetryAndFallback(async (modelName, isFallback) => {
        const chat = ai.chats.create({
          model: modelName,
          history: formattedHistory,
          config: {
            systemInstruction,
            ...(isFallback ? {} : { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }),
          },
        });
        const response = await chat.sendMessage({ message: message.trim() });
        return response.text ?? '';
      });

      res.json({ reply });
    } catch (error) {
      const { status, message } = formatErrorResponse(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/agents/shortlist', async (req: Request, res: Response) => {
    try {
      const {
        mode,
        query,
        agentSystemPrompt,
        aboutMePrompt,
        preferencesPrompt,
      } = req.body as {
        mode?: 'shortlist' | 'evaluate';
        query?: string;
        agentSystemPrompt?: string;
        aboutMePrompt?: string;
        preferencesPrompt?: string;
      };

      const ai = getAiClient();
      const systemInstruction = buildSystemInstruction({
        agentSystemPrompt: agentSystemPrompt || '',
        aboutMePrompt: aboutMePrompt || '',
        preferencesPrompt: preferencesPrompt || '',
      });

      const userPrompt =
        mode === 'evaluate'
          ? `Evaluate the applicant's admission chances and fit for this specific program/university request: "${query || ''}". Return a JSON array with 1 to 3 matching program entries (include exact program variants if relevant). Be candid and realistic.`
          : `Shortlist 5 strong European Masters courses + universities matching the applicant's profile and preferences. ${
              query?.trim() ? `Additional focus from user: ${query.trim()}` : ''
            } Ensure a balanced mix (Reach, Target, Safe) across preferred European countries (Germany, Italy, France, Ireland, UK, or others in preferences). Remember: whyGoodLine1 and whyGoodLine2 must be 2 concise crisp lines; alumniAndCareers must be 1 strong line covering alumni outcomes and high-paying/successful career paths.`;

      const jsonText = await runWithRetryAndFallback(async (modelName, isFallback) => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: userPrompt,
          config: {
            systemInstruction,
            ...(isFallback ? {} : { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  university: { type: Type.STRING, description: 'Full official university name.' },
                  courseName: { type: Type.STRING, description: 'Official Masters program title (e.g., MSc Computer Science).' },
                  country: { type: Type.STRING, description: 'Country in Europe.' },
                  tuitionAndCost: { type: Type.STRING, description: 'Annual tuition fee + monthly living estimate in EUR/GBP + scholarship note.' },
                  chancesScore: { type: Type.NUMBER, description: 'Estimated admission probability 0 to 100 based strictly on applicant profile.' },
                  chancesTier: { type: Type.STRING, description: 'Must be exactly one of: Reach, Target, Safe.' },
                  chancesRationale: { type: Type.STRING, description: 'Candid explanation of strengths, gaps, and grade/ECTS fit.' },
                  whyGoodLine1: { type: Type.STRING, description: 'First concise line explaining why this program fits the user.' },
                  whyGoodLine2: { type: Type.STRING, description: 'Second concise line explaining curriculum, lab, or location advantage.' },
                  alumniAndCareers: { type: Type.STRING, description: 'One concise line on what alumni have done and high-paying/successful career paths.' },
                  nextSteps: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: '3 to 5 concrete immediate next steps to prepare and apply.',
                  },
                  deadline: { type: Type.STRING, description: 'Typical application window or deadline (e.g., Jan 15 / May 31).' },
                },
                required: [
                  'university',
                  'courseName',
                  'country',
                  'tuitionAndCost',
                  'chancesScore',
                  'chancesTier',
                  'chancesRationale',
                  'whyGoodLine1',
                  'whyGoodLine2',
                  'alumniAndCareers',
                  'nextSteps',
                  'deadline',
                ],
              },
            },
          },
        });
        return (response.text ?? '[]').trim();
      });

      const items = parseModelJson<unknown[]>(jsonText, 'array');
      res.json({ items });
    } catch (error) {
      const { status, message } = formatErrorResponse(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/agents/pathways', async (req: Request, res: Response) => {
    try {
      const { query, agentSystemPrompt, aboutMePrompt, preferencesPrompt } = req.body as {
        query?: string;
        agentSystemPrompt?: string;
        aboutMePrompt?: string;
        preferencesPrompt?: string;
      };

      const ai = getAiClient();
      const systemInstruction = buildSystemInstruction({
        agentSystemPrompt: agentSystemPrompt || '',
        aboutMePrompt: aboutMePrompt || '',
        preferencesPrompt: preferencesPrompt || '',
      });

      const userPrompt = `Suggest 6 high-potential options for the applicant: 3 "Adjacent Field" pivots they qualify for based strictly on their background, and 3 "Funded Research Program" tracks in Europe offering stipends, fellowships, tuition waivers, or paid HiWi/RA exposure. ${
        query?.trim() ? `User focus: ${query.trim()}` : ''
      }`;

      const jsonText = await runWithRetryAndFallback(async (modelName, isFallback) => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: userPrompt,
          config: {
            systemInstruction,
            ...(isFallback ? {} : { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: 'Name of adjacent field or funded research Masters/track.' },
                  pathwayType: { type: Type.STRING, description: 'Must be exactly "Adjacent Field" or "Funded Research Program".' },
                  institutionOrRegion: { type: Type.STRING, description: 'Key European universities, research institutes, or country hubs.' },
                  stipendAndFunding: { type: Type.STRING, description: 'Stipend amount, salary, waiver, or fellowship details.' },
                  exposureAndFit: { type: Type.STRING, description: 'Why this fits the applicant and the research/career exposure it unlocks.' },
                  howToQualify: { type: Type.STRING, description: 'Concrete eligibility checks and preparation steps.' },
                },
                required: [
                  'title',
                  'pathwayType',
                  'institutionOrRegion',
                  'stipendAndFunding',
                  'exposureAndFit',
                  'howToQualify',
                ],
              },
            },
          },
        });
        return (response.text ?? '[]').trim();
      });

      const items = parseModelJson<unknown[]>(jsonText, 'array');
      res.json({ items });
    } catch (error) {
      const { status, message } = formatErrorResponse(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/agents/tasks', async (req: Request, res: Response) => {
    try {
      const {
        query,
        agentSystemPrompt,
        aboutMePrompt,
        preferencesPrompt,
        shortlistContext,
      } = req.body as {
        query?: string;
        agentSystemPrompt?: string;
        aboutMePrompt?: string;
        preferencesPrompt?: string;
        shortlistContext?: string;
      };

      const ai = getAiClient();
      const systemInstruction = buildSystemInstruction({
        agentSystemPrompt: agentSystemPrompt || '',
        aboutMePrompt: aboutMePrompt || '',
        preferencesPrompt: preferencesPrompt || '',
        shortlistContext,
      });

      const userPrompt = `Generate 8 concrete, chronological application timeline tasks and profile-building milestones tailored to the applicant's background, target countries, and shortlisted programs. Include country-specific portals (Uni-Assist/VPD, Campus France, Universitaly/DSU, etc.) and profile-strengthening tasks. ${
        query?.trim() ? `Specific focus: ${query.trim()}` : ''
      }`;

      const jsonText = await runWithRetryAndFallback(async (modelName, isFallback) => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: userPrompt,
          config: {
            systemInstruction,
            ...(isFallback ? {} : { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING, description: 'Clear actionable milestone title.' },
                  category: {
                    type: Type.STRING,
                    description: 'One of: Documents, Exams, Applications, Essays, Scholarships, Visa & Prep, Profile Building.',
                  },
                  programName: { type: Type.STRING, description: 'Associated program/country or "All European Applications".' },
                  dueDate: { type: Type.STRING, description: 'Target timeframe or date (e.g., Dec 2026 or 2027-01-15).' },
                  priority: { type: Type.STRING, description: 'One of: High, Medium, Low.' },
                  notes: { type: Type.STRING, description: 'How to execute this step and why it matters.' },
                },
                required: ['title', 'category', 'programName', 'dueDate', 'priority', 'notes'],
              },
            },
          },
        });
        return (response.text ?? '[]').trim();
      });

      const items = parseModelJson<unknown[]>(jsonText, 'array');
      res.json({ items });
    } catch (error) {
      const { status, message } = formatErrorResponse(error);
      res.status(status).json({ error: message });
    }
  });

  app.post('/api/agents/draft-document', async (req: Request, res: Response) => {
    try {
      const {
        docType,
        targetProgram,
        targetUniversity,
        instructions,
        agentSystemPrompt,
        aboutMePrompt,
        preferencesPrompt,
      } = req.body as {
        docType?: string;
        targetProgram?: string;
        targetUniversity?: string;
        instructions?: string;
        agentSystemPrompt?: string;
        aboutMePrompt?: string;
        preferencesPrompt?: string;
      };

      const ai = getAiClient();
      const systemInstruction = buildSystemInstruction({
        agentSystemPrompt: agentSystemPrompt || '',
        aboutMePrompt: aboutMePrompt || '',
        preferencesPrompt: preferencesPrompt || '',
      });

      const userPrompt = `Draft a tailored ${docType || 'SOP'} for:
- Target University: ${targetUniversity || 'Target European University'}
- Target Program: ${targetProgram || 'Target Masters Program'}
- Additional Instructions / Essay Prompt: ${instructions || 'Write a strong, evidence-led academic draft grounded strictly in my ABOUT ME history.'}

Remember: NEVER fabricate facts not in ABOUT ME. If a specific detail would strengthen a section, insert [INSERT DETAIL: ...]. Return clean JSON.`;

      const jsonText = await runWithRetryAndFallback(async (modelName, isFallback) => {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: userPrompt,
          config: {
            systemInstruction,
            ...(isFallback ? {} : { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } }),
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING, description: 'Document title.' },
                docType: {
                  type: Type.STRING,
                  description: 'One of: SOP, LOR_Academic, LOR_Industry, Personal_Statement, Program_Essay, Scholarship_Essay.',
                },
                targetProgram: { type: Type.STRING },
                targetUniversity: { type: Type.STRING },
                content: { type: Type.STRING, description: 'Full tailored document text.' },
                notes: { type: Type.STRING, description: 'Editorial notes, missing details to fill in, and tailoring tips.' },
              },
              required: ['title', 'docType', 'targetProgram', 'targetUniversity', 'content', 'notes'],
            },
          },
        });
        return (response.text ?? '{}').trim();
      });

      const draft = parseModelJson<Record<string, unknown>>(jsonText, 'object');
      res.json({ draft });
    } catch (error) {
      const { status, message } = formatErrorResponse(error);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AdmitAtlas server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
