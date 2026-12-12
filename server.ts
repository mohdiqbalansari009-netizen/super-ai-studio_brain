import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

// Strictly FREE-TIER Gemini models only (zero paid-only models)
const MODEL_FREE_PRIMARY = 'gemini-4-hydrogen';
const MODEL_FREE_FALLBACK = 'gemini-3.5-flash-lite';

// In-memory Free-Tier RPM shield (protects free quota from accidental rapid bursts)
const FREE_RPM_LIMIT = 15;
const WINDOW_MS = 60_000;
const requestTimestamps: number[] = [];

function checkFreeTierRateLimit(req: Request, res: Response, next: NextFunction) {
  if (!req.path.startsWith('/api/ai/')) return next();
  const now = Date.now();
  while (requestTimestamps.length > 0 && now - requestTimestamps[0] > WINDOW_MS) {
    requestTimestamps.shift();
  }
  if (requestTimestamps.length >= FREE_RPM_LIMIT) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((WINDOW_MS - (now - requestTimestamps[0])) / 1000)
    );
    res.setHeader('Retry-After', String(retryAfterSeconds));
    return res.status(429).json({
      error: `Free AI rate limit reached (${FREE_RPM_LIMIT} requests/min). Please wait ${retryAfterSeconds}s and try again — all browser-local tools (FFmpeg.wasm Editor, HD Canvas Thumbnail Lab, IndexedDB Library, Calendar) remain 100% usable while waiting.`,
      code: 'FREE_TIER_RATE_LIMIT',
      retryAfterSeconds,
    });
  }
  requestTimestamps.push(now);
  return next();
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function generateFreeTierContent(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>,
  allowLiteFallback = true
) {
  try {
    return await ai.models.generateContent({
      ...params,
      model: MODEL_FREE_PRIMARY,
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    // If primary free model hits transient rate-limit, try secondary free-tier model once
    if (allowLiteFallback && (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429'))) {
      return await ai.models.generateContent({
        ...params,
        model: MODEL_FREE_FALLBACK,
      });
    }
    throw err;
  }
}

function cleanString(value: unknown, maxLen = 2000): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function cleanStringArray(value: unknown, maxItems = 20, maxLen = 240): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function parseJsonResponse<T>(rawText: string | undefined, fallback: T): T {
  if (!rawText) return fallback;
  const trimmed = rawText.trim();
  const fenced = trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  try {
    return JSON.parse(fenced) as T;
  } catch {
    return fallback;
  }
}

function handleGeminiError(res: Response, error: unknown, context: string) {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[${context}] Free-tier Gemini API error:`, message);

  if (message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
    return res.status(502).json({
      error:
        'Free-tier Gemini API key is invalid or unavailable. Check GEMINI_API_KEY in Settings > Secrets. All offline/local browser tools continue working at zero cost.',
      code: 'GEMINI_AUTH_ERROR',
    });
  }
  if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
    return res.status(429).json({
      error:
        'Google Gemini Free Tier quota or rate limit was temporarily reached. No paid billing is activated. Wait 30–60 seconds and retry, or continue using local tools (FFmpeg.wasm Editor, Thumbnail Canvas, IndexedDB Library, Calendar).',
      code: 'FREE_TIER_QUOTA_EXCEEDED',
      retryAfterSeconds: 45,
    });
  }
  return res.status(500).json({
    error: `Free-tier AI processing failed for ${context}. Please retry in a moment.`,
    code: 'GEMINI_INTERNAL_ERROR',
  });
}

function requireGemini(res: Response): GoogleGenAI | null {
  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error:
        'Free-tier Gemini AI is currently unconfigured (GEMINI_API_KEY not set on server). You can continue using all local browser tools (FFmpeg.wasm Smart Video Editor, HD Canvas Thumbnail Lab, IndexedDB Library, Content Calendar, and CSV Analytics) at $0 cost.',
      code: 'GEMINI_NOT_CONFIGURED',
    });
    return null;
  }
  return ai;
}

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '2mb' }));
app.use(checkFreeTierRateLimit);

app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// 1. Health & Strictly Zero-Cost Capability Matrix
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, mode: 'zero-cost-free-tier', timestamp: new Date().toISOString() });
});

app.get('/api/integrations/status', (_req: Request, res: Response) => {
  const firebaseConfigPath = path.resolve(__dirname, 'firebase-applet-config.json');
  const firebaseConfigured = fs.existsSync(firebaseConfigPath);
  const geminiConfigured = Boolean(process.env.GEMINI_API_KEY?.trim());

  res.json({
    integrations: {
      geminiFreeTier: {
        active: geminiConfigured,
        model: `${MODEL_FREE_PRIMARY} (fallback: ${MODEL_FREE_FALLBACK})`,
        tier: 'Free Tier Only ($0)',
        detail: geminiConfigured
          ? `Active on free-tier Gemini models (${MODEL_FREE_PRIMARY} + Search Grounding) with automatic rate-limit protection (${FREE_RPM_LIMIT} req/min).`
          : 'Awaiting free-tier GEMINI_API_KEY. All browser-local tools work without any API key.',
      },
      indexedDbLocalStorage: {
        active: true,
        tier: '100% Free Browser-Native',
        detail:
          'Primary local-first IndexedDB database stores scripts, thumbnails, calendar schedules, and imported analytics directly on device with zero cloud cost.',
      },
      ffmpegWasmBrowser: {
        active: true,
        tier: '100% Free Client-Side WASM',
        detail:
          'Browser-native FFmpeg.wasm trims MP4/MOV/WebM videos, extracts MP3/WAV audio, converts 9:16 Shorts crops, and captures PNG frames directly on device.',
      },
      thumbnailCanvasEngine: {
        active: true,
        tier: '100% Free Browser Canvas',
        detail:
          'HD 16:9 (1280×720) & 9:16 (720×1280) HTML5 Canvas designer with UTF-8 / RTL typography and instant PNG export — zero paid image APIs.',
      },
      firebaseSparkOptional: {
        active: firebaseConfigured,
        tier: 'Optional Spark Free Tier ($0)',
        detail: firebaseConfigured
          ? 'Optional Firebase Spark free-tier Google Sign-In & Firestore sync available if you choose to sign in. No billing required.'
          : 'Running purely in local IndexedDB mode.',
      },
    },
  });
});

// 2. AI Creator Brain (Free Tier Only)
app.post('/api/ai/brain', async (req: Request, res: Response) => {
  const ai = requireGemini(res);
  if (!ai) return;

  const goal = cleanString(req.body?.goal, 1200);
  const niche = cleanString(req.body?.niche, 200);
  const language = cleanString(req.body?.language, 60) || 'English';
  const formatFocus = cleanString(req.body?.formatFocus, 40) || 'Both Shorts & Long-Form';
  const channelStatsSummary = cleanString(req.body?.channelStatsSummary, 1500);
  const recentProjects = cleanStringArray(req.body?.recentProjects, 10, 180);

  if (!goal) {
    return res.status(400).json({ error: 'Please describe your creator goal or question.' });
  }

  try {
    const response = await generateFreeTierContent(ai, {
      contents: `Creator Goal / Question: ${goal}
Channel Niche: ${niche || 'Not specified'}
Primary Language: ${language}
Format Focus: ${formatFocus}
Provided Channel Data (use ONLY if provided; NEVER invent analytics): ${channelStatsSummary || 'No connected channel analytics provided yet.'}
Recent Workspace Projects: ${recentProjects.length ? recentProjects.join('; ') : 'None saved yet.'}`,
      config: {
        systemInstruction: `You are SUPER AI YOUTUBE's central AI Creator Brain — an expert YouTube Growth Strategist.
CRITICAL HONESTY RULE: Never invent channel analytics or claim to have analyzed a YouTube channel unless actual metrics were provided in the prompt.
Return clean structured JSON with actionable, specific strategies, topic recommendations, a 7-day plan, and confidence levels (High, Medium, Exploratory) with transparent reasoning.`,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            executiveSummary: { type: Type.STRING },
            dataBasisNote: { type: Type.STRING },
            strategyPillars: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  action: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  confidence: { type: Type.STRING },
                },
                required: ['title', 'action', 'reason', 'confidence'],
              },
            },
            recommendedTopics: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topic: { type: Type.STRING },
                  format: { type: Type.STRING },
                  hookIdea: { type: Type.STRING },
                  whyItWorks: { type: Type.STRING },
                  confidence: { type: Type.STRING },
                },
                required: ['topic', 'format', 'hookIdea', 'whyItWorks', 'confidence'],
              },
            },
            weeklyPlan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.STRING },
                  focus: { type: Type.STRING },
                  format: { type: Type.STRING },
                  deliverable: { type: Type.STRING },
                },
                required: ['day', 'focus', 'format', 'deliverable'],
              },
            },
          },
          required: [
            'executiveSummary',
            'dataBasisNote',
            'strategyPillars',
            'recommendedTopics',
            'weeklyPlan',
          ],
        },
      },
    });

    const data = parseJsonResponse(response.text, null);
    if (!data) {
      return res.status(502).json({ error: 'Received an unexpected format from AI Creator Brain.' });
    }
    res.json({ result: data });
  } catch (error) {
    handleGeminiError(res, error, 'AI Creator Brain');
  }
});

// 3. Viral Trend Radar (Free Google Search Grounding Only — Zero YouTube API Key Needed)
app.post('/api/ai/trends', async (req: Request, res: Response) => {
  const ai = requireGemini(res);
  if (!ai) return;

  const queryText = cleanString(req.body?.query, 300);
  const country = cleanString(req.body?.country, 60) || 'Global';
  const language = cleanString(req.body?.language, 60) || 'English';
  const format = cleanString(req.body?.format, 20) || 'both';

  if (!queryText) {
    return res.status(400).json({ error: 'Enter a niche, keyword, or topic to scan trends.' });
  }

  try {
    const groundedResponse = await generateFreeTierContent(
      ai,
      {
        contents: `Research current trending YouTube topics, breakout searches, and viewer questions related to "${queryText}" for creators targeting ${country} in ${language} (format filter: ${format}).
Provide:
1. A concise factual summary of what is currently trending based on live web search results.
2. 6 specific YouTube topic opportunities with: topic title, recommended format (Shorts or Long-Form), search intent (Informational, Tutorial, Comparison, Entertainment, News/Reaction), competition indicator (Low, Medium, High), estimated opportunity level (AI Prediction: 1-100), primary keywords, and why viewers are searching now.
Format your response strictly as JSON with keys: summary, topics (array of {title, format, searchIntent, competition, opportunityPrediction, keywords, reasoning, trendSignalType}).`,
        config: {
          tools: [{ googleSearch: {} }],
        },
      },
      false
    );

    const rawChunks =
      groundedResponse.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
    const verifiedSources = rawChunks
      .filter((c: { web?: { uri?: string; title?: string } }) => c?.web?.uri)
      .map((c: { web?: { uri?: string; title?: string } }) => ({
        title: c.web?.title || 'Web Source',
        url: c.web?.uri || '',
      }))
      .slice(0, 8);

    let parsed = parseJsonResponse<{
      summary?: string;
      topics?: Array<{
        title: string;
        format: string;
        searchIntent: string;
        competition: string;
        opportunityPrediction: number;
        keywords: string[];
        reasoning: string;
        trendSignalType: string;
      }>;
    }>(groundedResponse.text, {});

    if (!parsed.topics || !Array.isArray(parsed.topics) || parsed.topics.length === 0) {
      const structured = await generateFreeTierContent(ai, {
        contents: `Convert this trend research into strict JSON:\n${groundedResponse.text || queryText}`,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              topics: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    format: { type: Type.STRING },
                    searchIntent: { type: Type.STRING },
                    competition: { type: Type.STRING },
                    opportunityPrediction: { type: Type.NUMBER },
                    keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                    reasoning: { type: Type.STRING },
                    trendSignalType: { type: Type.STRING },
                  },
                  required: [
                    'title',
                    'format',
                    'searchIntent',
                    'competition',
                    'opportunityPrediction',
                    'keywords',
                    'reasoning',
                    'trendSignalType',
                  ],
                },
              },
            },
            required: ['summary', 'topics'],
          },
        },
      });
      parsed = parseJsonResponse(structured.text, { summary: groundedResponse.text || '', topics: [] });
    }

    res.json({
      result: {
        summary: parsed.summary || 'Trend scan complete.',
        topics: parsed.topics || [],
        verifiedWebSources: verifiedSources,
        distinctionNotice:
          'Verified Sources come directly from free-tier Google Search Grounding (zero paid APIs required). Opportunity scores and competition ratings are AI predictions, not official YouTube search volume metrics.',
      },
    });
  } catch (error) {
    handleGeminiError(res, error, 'Viral Trend Radar');
  }
});

// 4. One Click Video Factory (All 15 Deliverables)
app.post('/api/ai/video-factory', async (req: Request, res: Response) => {
  const ai = requireGemini(res);
  if (!ai) return;

  const topic = cleanString(req.body?.topic, 400);
  const format = req.body?.format === 'shorts' ? 'shorts' : 'long';
  const language = cleanString(req.body?.language, 60) || 'English';
  const country = cleanString(req.body?.country, 60) || 'Global';
  const duration = cleanString(req.body?.duration, 40) || (format === 'shorts' ? '60 seconds' : '10 minutes');
  const style = cleanString(req.body?.style, 80) || 'Educational & High-Retention';
  const audience = cleanString(req.body?.audience, 120) || 'General YouTube viewers';

  if (!topic) {
    return res.status(400).json({ error: 'Please enter a video topic to generate your production package.' });
  }

  try {
    const response = await generateFreeTierContent(ai, {
      contents: `Build a complete, production-ready YouTube ${format === 'shorts' ? 'Shorts (9:16 vertical)' : 'Long-Form (16:9 widescreen)'} video project package.
Topic: ${topic}
Target Language (write script, titles, description, hooks, subtitles in this language using native Unicode script): ${language}
Target Country / Region: ${country}
Target Duration: ${duration}
Content Style: ${style}
Audience Type: ${audience}

Deliver ALL 15 components thoroughly and originally:
1. originalConcept
2. openingHook (first 3-5 seconds)
3. completeScript (well-paced with visual cues)
4. storyboard (array of 5-8 scenes: sceneNumber, timecode, visualAction, cameraAndFraming, audioCue)
5. imagePrompts (4-6 high-detail prompts for visual assets)
6. videoPrompts (4-6 high-detail prompts for B-roll / motion shots)
7. voiceoverScript (clean spoken narration ready for recording)
8. subtitlesSrt (valid SRT timestamped subtitle text)
9. backgroundMusicSuggestions (3-5 mood, BPM, genre & YouTube Audio Library free search terms)
10. titleOptions (5 compelling non-clickbait titles)
11. description (SEO-structured YouTube description with call-to-action)
12. hashtags (8-12 relevant hashtags starting with #)
13. tags (12-18 clean YouTube tags)
14. thumbnailConcepts (3 distinct concepts: style, headlineText, visualLayout, colorDirection)
15. productionChecklist (8-10 step-by-step pre-shoot to upload checklist items)`,
      config: {
        systemInstruction:
          'You are SUPER AI YOUTUBE One Click Video Factory — a world-class YouTube Director, Scriptwriter, and SEO Strategist. Produce authentic, high-retention, original creator packages. Never claim a video file has been rendered.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            originalConcept: { type: Type.STRING },
            openingHook: { type: Type.STRING },
            completeScript: { type: Type.STRING },
            storyboard: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sceneNumber: { type: Type.INTEGER },
                  timecode: { type: Type.STRING },
                  visualAction: { type: Type.STRING },
                  cameraAndFraming: { type: Type.STRING },
                  audioCue: { type: Type.STRING },
                },
                required: ['sceneNumber', 'timecode', 'visualAction', 'cameraAndFraming', 'audioCue'],
              },
            },
            imagePrompts: { type: Type.ARRAY, items: { type: Type.STRING } },
            videoPrompts: { type: Type.ARRAY, items: { type: Type.STRING } },
            voiceoverScript: { type: Type.STRING },
            subtitlesSrt: { type: Type.STRING },
            backgroundMusicSuggestions: { type: Type.ARRAY, items: { type: Type.STRING } },
            titleOptions: { type: Type.ARRAY, items: { type: Type.STRING } },
            description: { type: Type.STRING },
            hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            thumbnailConcepts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  style: { type: Type.STRING },
                  headlineText: { type: Type.STRING },
                  visualLayout: { type: Type.STRING },
                  colorDirection: { type: Type.STRING },
                },
                required: ['style', 'headlineText', 'visualLayout', 'colorDirection'],
              },
            },
            productionChecklist: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'originalConcept',
            'openingHook',
            'completeScript',
            'storyboard',
            'imagePrompts',
            'videoPrompts',
            'voiceoverScript',
            'subtitlesSrt',
            'backgroundMusicSuggestions',
            'titleOptions',
            'description',
            'hashtags',
            'tags',
            'thumbnailConcepts',
            'productionChecklist',
          ],
        },
      },
    });

    const data = parseJsonResponse(response.text, null);
    if (!data) {
      return res.status(502).json({ error: 'Video Factory returned malformed output. Please try again.' });
    }
    res.json({ result: data });
  } catch (error) {
    handleGeminiError(res, error, 'One Click Video Factory');
  }
});

// 5. Shorts Studio (9:16, 15-180s)
app.post('/api/ai/shorts', async (req: Request, res: Response) => {
  const ai = requireGemini(res);
  if (!ai) return;

  const topic = cleanString(req.body?.topic, 400);
  const durationSeconds = Math.min(180, Math.max(15, Number(req.body?.durationSeconds || 60)));
  const language = cleanString(req.body?.language, 60) || 'English';
  const style = cleanString(req.body?.style, 80) || 'Fast-paced storytelling';

  if (!topic) {
    return res.status(400).json({ error: 'Enter a Shorts topic to generate a 9:16 blueprint.' });
  }

  try {
    const response = await generateFreeTierContent(ai, {
      contents: `Design a vertical 9:16 YouTube Short (${durationSeconds} seconds) in ${language}.
Topic: ${topic}
Style: ${style}
Generate 5 viral opening hooks (0-3s), retention improvement tactics, second-by-second scene breakdown, punchy voiceover text, timed SRT captions, short-form SEO (title, description, hashtags), and a 9:16 cover frame concept.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            hooks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  angle: { type: Type.STRING },
                  spokenLine: { type: Type.STRING },
                  onScreenText: { type: Type.STRING },
                },
                required: ['angle', 'spokenLine', 'onScreenText'],
              },
            },
            retentionBoosters: { type: Type.ARRAY, items: { type: Type.STRING } },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timeRange: { type: Type.STRING },
                  visual9x16: { type: Type.STRING },
                  spokenText: { type: Type.STRING },
                  patternInterrupt: { type: Type.STRING },
                },
                required: ['timeRange', 'visual9x16', 'spokenText', 'patternInterrupt'],
              },
            },
            voiceoverText: { type: Type.STRING },
            captionsSrt: { type: Type.STRING },
            seoTitle: { type: Type.STRING },
            seoDescription: { type: Type.STRING },
            hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
            coverConcept: {
              type: Type.OBJECT,
              properties: {
                headline: { type: Type.STRING },
                visualDirection: { type: Type.STRING },
                safeZoneTip: { type: Type.STRING },
              },
              required: ['headline', 'visualDirection', 'safeZoneTip'],
            },
          },
          required: [
            'hooks',
            'retentionBoosters',
            'scenes',
            'voiceoverText',
            'captionsSrt',
            'seoTitle',
            'seoDescription',
            'hashtags',
            'coverConcept',
          ],
        },
      },
    });

    res.json({ result: parseJsonResponse(response.text, null) });
  } catch (error) {
    handleGeminiError(res, error, 'Shorts Studio');
  }
});

// 6. Long Video Studio (16:9)
app.post('/api/ai/long-video', async (req: Request, res: Response) => {
  const ai = requireGemini(res);
  if (!ai) return;

  const topic = cleanString(req.body?.topic, 400);
  const durationMinutes = Math.min(60, Math.max(4, Number(req.body?.durationMinutes || 12)));
  const language = cleanString(req.body?.language, 60) || 'English';
  const style = cleanString(req.body?.style, 80) || 'Documentary & Deep Dive';

  if (!topic) {
    return res.status(400).json({ error: 'Enter a long-form video topic first.' });
  }

  try {
    const response = await generateFreeTierContent(ai, {
      contents: `Plan a 16:9 long-form YouTube video (~${durationMinutes} minutes) in ${language}.
Topic: ${topic}
Style: ${style}
Generate: compelling intro script (first 45s), structured chapters with exact timestamps, full long-form script, B-roll shot list, outro with next-video bridge, voiceover notes, starter SRT subtitles, and long-form SEO metadata.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            introScript: { type: Type.STRING },
            chapters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timestamp: { type: Type.STRING },
                  title: { type: Type.STRING },
                  keyPoints: { type: Type.STRING },
                  bRollSuggestion: { type: Type.STRING },
                },
                required: ['timestamp', 'title', 'keyPoints', 'bRollSuggestion'],
              },
            },
            fullScript: { type: Type.STRING },
            outroScript: { type: Type.STRING },
            bRollShotList: { type: Type.ARRAY, items: { type: Type.STRING } },
            voiceoverNotes: { type: Type.STRING },
            subtitlesSrt: { type: Type.STRING },
            seoTitle: { type: Type.STRING },
            seoDescription: { type: Type.STRING },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: [
            'introScript',
            'chapters',
            'fullScript',
            'outroScript',
            'bRollShotList',
            'voiceoverNotes',
            'subtitlesSrt',
            'seoTitle',
            'seoDescription',
            'tags',
          ],
        },
      },
    });

    res.json({ result: parseJsonResponse(response.text, null) });
  } catch (error) {
    handleGeminiError(res, error, 'Long Video Studio');
  }
});

// 7. Smart Video Editor AI Advisor
app.post('/api/ai/editor-analyze', async (req: Request, res: Response) => {
  const ai = requireGemini(res);
  if (!ai) return;

  const fileName = cleanString(req.body?.fileName, 200);
  const format = cleanString(req.body?.format, 40);
  const durationSeconds = Number(req.body?.durationSeconds || 0);
  const width = Number(req.body?.width || 0);
  const height = Number(req.body?.height || 0);
  const silenceSegments = Array.isArray(req.body?.silenceSegments)
    ? req.body.silenceSegments.slice(0, 40)
    : [];
  const openingEnergy = Number(req.body?.openingEnergy || 0);
  const averageEnergy = Number(req.body?.averageEnergy || 0);
  const creatorGoal = cleanString(req.body?.creatorGoal, 400);

  if (!fileName || durationSeconds <= 0) {
    return res.status(400).json({ error: 'Valid measured video metadata is required.' });
  }

  try {
    const response = await generateFreeTierContent(ai, {
      contents: `Analyze these REAL client-measured video diagnostics (do NOT claim you watched visuals beyond the measured metadata and audio waveform stats):
File: ${fileName} (${format})
Measured Duration: ${durationSeconds.toFixed(1)}s
Resolution: ${width}x${height} (${height > width ? 'Vertical 9:16 Shorts' : 'Landscape 16:9'})
Opening 5s Audio RMS Energy: ${openingEnergy.toFixed(4)} vs Overall Average RMS: ${averageEnergy.toFixed(4)}
Detected Silence / Low-Audio Gaps (>0.75s): ${JSON.stringify(silenceSegments)}
Creator Intent: ${creatorGoal || 'Improve pacing, opening hook strength, and viewer retention'}

Provide honest, actionable editing recommendations, weak opening diagnosis, cut list guidance for the detected silence gaps, retention pacing advice, and an editable SRT caption template aligned to the measured duration.`,
      config: {
        systemInstruction:
          'You are an honest Smart Video Editor assistant. Base technical observations strictly on the provided measured file metadata, resolution, and Web Audio silence/energy telemetry.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            openingDiagnosis: { type: Type.STRING },
            weakOpeningFlag: { type: Type.BOOLEAN },
            pacingSummary: { type: Type.STRING },
            recommendedCuts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  timeRange: { type: Type.STRING },
                  action: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
                required: ['timeRange', 'action', 'reason'],
              },
            },
            editingRecommendations: { type: Type.ARRAY, items: { type: Type.STRING } },
            captionTemplateSrt: { type: Type.STRING },
          },
          required: [
            'openingDiagnosis',
            'weakOpeningFlag',
            'pacingSummary',
            'recommendedCuts',
            'editingRecommendations',
            'captionTemplateSrt',
          ],
        },
      },
    });

    res.json({ result: parseJsonResponse(response.text, null) });
  } catch (error) {
    handleGeminiError(res, error, 'Smart Video Editor');
  }
});

// 8. Thumbnail Lab (Free-Tier AI Concepts + Browser HD Canvas)
app.post('/api/ai/thumbnails', async (req: Request, res: Response) => {
  const ai = requireGemini(res);
  if (!ai) return;

  const topic = cleanString(req.body?.topic, 300);
  const language = cleanString(req.body?.language, 60) || 'English';
  const aspectRatio = req.body?.aspectRatio === '9:16' ? '9:16' : '16:9';

  if (!topic) {
    return res.status(400).json({ error: 'Enter a video topic to generate 3 thumbnail concepts.' });
  }

  try {
    const response = await generateFreeTierContent(ai, {
      contents: `Generate 3 distinctly different YouTube thumbnail concepts for "${topic}".
Aspect Ratio: ${aspectRatio}
On-Thumbnail Text Language (use short 2-5 punchy words in native Unicode script for this language): ${language}
Make the 3 visual styles clearly distinct (e.g. Bold Tech Contrast, Cinematic Storytelling, Minimalist Curiosity Split).
For each concept include: styleName, headline (2-5 punchy words), subheadline (short kicker), paletteAccent (hex code like #22D3EE or #A78BFA or #F59E0B), layoutNotes, detailedImagePrompt (for optional image generators), and abTestHypothesis.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            concepts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  styleName: { type: Type.STRING },
                  headline: { type: Type.STRING },
                  subheadline: { type: Type.STRING },
                  paletteAccent: { type: Type.STRING },
                  layoutNotes: { type: Type.STRING },
                  detailedImagePrompt: { type: Type.STRING },
                  abTestHypothesis: { type: Type.STRING },
                },
                required: [
                  'styleName',
                  'headline',
                  'subheadline',
                  'paletteAccent',
                  'layoutNotes',
                  'detailedImagePrompt',
                  'abTestHypothesis',
                ],
              },
            },
          },
          required: ['concepts'],
        },
      },
    });

    res.json({ result: parseJsonResponse(response.text, { concepts: [] }) });
  } catch (error) {
    handleGeminiError(res, error, 'Thumbnail Lab');
  }
});

// 9. SEO Master (Free-Tier AI)
app.post('/api/ai/seo', async (req: Request, res: Response) => {
  const ai = requireGemini(res);
  if (!ai) return;

  const topic = cleanString(req.body?.topic, 400);
  const currentTitle = cleanString(req.body?.currentTitle, 200);
  const language = cleanString(req.body?.language, 60) || 'English';
  const format = req.body?.format === 'shorts' ? 'Shorts' : 'Long-Form';

  if (!topic) {
    return res.status(400).json({ error: 'Enter a topic or video idea to optimize SEO.' });
  }

  try {
    const response = await generateFreeTierContent(ai, {
      contents: `Optimize YouTube SEO metadata for this ${format} video in ${language}.
Topic: ${topic}
Draft Title (if any): ${currentTitle || 'None'}
Rules: Avoid keyword stuffing, misleading clickbait, or policy-violating spam. Provide realistic search intent analysis and concrete metadata quality checks.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            primarySeoTitle: { type: Type.STRING },
            titleVariations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  angle: { type: Type.STRING },
                  characterCount: { type: Type.INTEGER },
                },
                required: ['title', 'angle', 'characterCount'],
              },
            },
            description: { type: Type.STRING },
            searchKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            tags: { type: Type.ARRAY, items: { type: Type.STRING } },
            hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
            searchIntent: { type: Type.STRING },
            qualityChecks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  check: { type: Type.STRING },
                  status: { type: Type.STRING },
                  note: { type: Type.STRING },
                },
                required: ['check', 'status', 'note'],
              },
            },
          },
          required: [
            'primarySeoTitle',
            'titleVariations',
            'description',
            'searchKeywords',
            'tags',
            'hashtags',
            'searchIntent',
            'qualityChecks',
          ],
        },
      },
    });

    res.json({ result: parseJsonResponse(response.text, null) });
  } catch (error) {
    handleGeminiError(res, error, 'SEO Master');
  }
});

// 10. Global Language Studio
app.post('/api/ai/translate', async (req: Request, res: Response) => {
  const ai = requireGemini(res);
  if (!ai) return;

  const sourceText = cleanString(req.body?.sourceText, 8000);
  const titleText = cleanString(req.body?.titleText, 240);
  const descriptionText = cleanString(req.body?.descriptionText, 3000);
  const targetLanguage = cleanString(req.body?.targetLanguage, 60) || 'Hindi';
  const targetRegion = cleanString(req.body?.targetRegion, 60) || 'India';
  const contentType = cleanString(req.body?.contentType, 40) || 'Script';

  if (!sourceText && !titleText) {
    return res.status(400).json({ error: 'Provide a script, subtitles, or title to localize.' });
  }

  try {
    const response = await generateFreeTierContent(ai, {
      contents: `Localize this YouTube ${contentType} into natural, creator-ready ${targetLanguage} (UTF-8 native script) tailored for viewers in ${targetRegion}.
Source Title: ${titleText || 'N/A'}
Source Description: ${descriptionText || 'N/A'}
Source Script / Subtitles:
${sourceText}

Preserve SRT timestamps if present. Provide culturally relevant regional topic adaptations and a review checklist for human verification (never claim 100% perfection).`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            translatedTitle: { type: Type.STRING },
            translatedDescription: { type: Type.STRING },
            translatedScript: { type: Type.STRING },
            regionalAdaptations: { type: Type.ARRAY, items: { type: Type.STRING } },
            regionalTopicIdeas: { type: Type.ARRAY, items: { type: Type.STRING } },
            reviewNotes: { type: Type.STRING },
          },
          required: [
            'translatedTitle',
            'translatedDescription',
            'translatedScript',
            'regionalAdaptations',
            'regionalTopicIdeas',
            'reviewNotes',
          ],
        },
      },
    });

    res.json({ result: parseJsonResponse(response.text, null) });
  } catch (error) {
    handleGeminiError(res, error, 'Global Language Studio');
  }
});

// 11. Content DNA Scanner
app.post('/api/ai/content-dna', async (req: Request, res: Response) => {
  const ai = requireGemini(res);
  if (!ai) return;

  const newIdea = cleanString(req.body?.newIdea, 2000);
  const previousIdeas = cleanStringArray(req.body?.previousIdeas, 20, 300);

  if (!newIdea) {
    return res.status(400).json({ error: 'Enter a script, concept, or video idea to scan.' });
  }

  try {
    const response = await generateFreeTierContent(ai, {
      contents: `Perform an advisory Content DNA & Originality Scan.
New Video Idea / Script Draft:
${newIdea}

Creator's Previous Saved Ideas / Titles:
${previousIdeas.length ? previousIdeas.map((p, i) => `${i + 1}. ${p}`).join('\n') : 'No prior saved videos yet — evaluate standalone originality & YouTube reused-content policy signals.'}

Remember: This is strictly an advisory tool, NOT a legal copyright clearance system.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            similarityAssessment: { type: Type.STRING },
            overlapLevel: { type: Type.STRING },
            repeatedPatterns: { type: Type.ARRAY, items: { type: Type.STRING } },
            originalityUpgrades: { type: Type.ARRAY, items: { type: Type.STRING } },
            reusedContentWarnings: { type: Type.ARRAY, items: { type: Type.STRING } },
            advisoryDisclaimer: { type: Type.STRING },
          },
          required: [
            'similarityAssessment',
            'overlapLevel',
            'repeatedPatterns',
            'originalityUpgrades',
            'reusedContentWarnings',
            'advisoryDisclaimer',
          ],
        },
      },
    });

    res.json({ result: parseJsonResponse(response.text, null) });
  } catch (error) {
    handleGeminiError(res, error, 'Content DNA Scanner');
  }
});

// 12. Copyright Risk Assistant
app.post('/api/ai/copyright-check', async (req: Request, res: Response) => {
  const ai = requireGemini(res);
  if (!ai) return;

  const musicSource = cleanString(req.body?.musicSource, 600);
  const footageSource = cleanString(req.body?.footageSource, 600);
  const imageSource = cleanString(req.body?.imageSource, 600);
  const videoContext = cleanString(req.body?.videoContext, 1000);

  if (!musicSource && !footageSource && !imageSource && !videoContext) {
    return res.status(400).json({ error: 'Describe at least one music, footage, or image source to review.' });
  }

  try {
    const response = await generateFreeTierContent(ai, {
      contents: `Review these planned YouTube video assets for copyright & reused-content risk considerations:
Music / Audio Sources: ${musicSource || 'Not specified'}
Video Clips / Third-Party Footage: ${footageSource || 'Not specified'}
Images / Graphics: ${imageSource || 'Not specified'}
Video Context & Transformative Value: ${videoContext || 'Not specified'}

CRITICAL RULE: Never promise copyright-free status or legal clearance without official license verification. Provide practical risk levels (Low Consideration, Caution Required, High Risk), attribution templates, and official YouTube policy references.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overallAdvisoryLevel: { type: Type.STRING },
            assetReviews: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  assetCategory: { type: Type.STRING },
                  riskIndicator: { type: Type.STRING },
                  consideration: { type: Type.STRING },
                  recommendedAction: { type: Type.STRING },
                },
                required: ['assetCategory', 'riskIndicator', 'consideration', 'recommendedAction'],
              },
            },
            attributionGuidance: { type: Type.ARRAY, items: { type: Type.STRING } },
            verificationChecklist: { type: Type.ARRAY, items: { type: Type.STRING } },
            legalDisclaimer: { type: Type.STRING },
          },
          required: [
            'overallAdvisoryLevel',
            'assetReviews',
            'attributionGuidance',
            'verificationChecklist',
            'legalDisclaimer',
          ],
        },
      },
    });

    res.json({ result: parseJsonResponse(response.text, null) });
  } catch (error) {
    handleGeminiError(res, error, 'Copyright Risk Assistant');
  }
});

// 13. Creator Autopilot
app.post('/api/ai/autopilot', async (req: Request, res: Response) => {
  const ai = requireGemini(res);
  if (!ai) return;

  const niche = cleanString(req.body?.niche, 200) || 'YouTube Creator';
  const unfinishedProjects = cleanStringArray(req.body?.unfinishedProjects, 15, 160);
  const scheduledItems = cleanStringArray(req.body?.scheduledItems, 15, 160);
  const audienceRegion = cleanString(req.body?.audienceRegion, 80) || 'Global';

  try {
    const response = await generateFreeTierContent(ai, {
      contents: `Generate a Creator Autopilot workflow plan for a ${niche} channel targeting ${audienceRegion}.
Unfinished Workspace Projects: ${unfinishedProjects.length ? unfinishedProjects.join('; ') : 'None yet'}
Current Calendar Items: ${scheduledItems.length ? scheduledItems.join('; ') : 'None scheduled'}

Return daily priority tasks, a weekly execution focus, 3 content opportunities, publishing draft reminders (explicitly noting user approval is required before publishing), and general audience-window scheduling guidance.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            dailyTasks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  priority: { type: Type.STRING },
                  category: { type: Type.STRING },
                  reason: { type: Type.STRING },
                },
                required: ['title', 'priority', 'category', 'reason'],
              },
            },
            weeklyFocus: { type: Type.STRING },
            schedulingWindowNote: { type: Type.STRING },
            contentOpportunities: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['dailyTasks', 'weeklyFocus', 'schedulingWindowNote', 'contentOpportunities'],
        },
      },
    });

    res.json({ result: parseJsonResponse(response.text, null) });
  } catch (error) {
    handleGeminiError(res, error, 'Creator Autopilot');
  }
});

// 14. Growth Report
app.post('/api/ai/growth-report', async (req: Request, res: Response) => {
  const ai = requireGemini(res);
  if (!ai) return;

  const dataSource = cleanString(req.body?.dataSource, 40) || 'workspace_activity';
  const measuredStats = cleanString(req.body?.measuredStats, 2000);
  const niche = cleanString(req.body?.niche, 200) || 'General YouTube';

  try {
    const response = await generateFreeTierContent(ai, {
      contents: `Create a personalized Creator Growth Report for a ${niche} channel.
Data Source Label: ${dataSource}
Measured Input Stats (ONLY cite these as measured; never fabricate additional numbers):
${measuredStats || 'Rely strictly on the provided workspace project/calendar metrics.'}

Clearly separate observed factual findings from AI-generated recommendations across Shorts performance, Long-form strategy, publishing consistency, engagement, and next 3 concrete actions.`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            reportTitle: { type: Type.STRING },
            measuredObservations: { type: Type.ARRAY, items: { type: Type.STRING } },
            aiSuggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  area: { type: Type.STRING },
                  recommendation: { type: Type.STRING },
                  expectedImpact: { type: Type.STRING },
                },
                required: ['area', 'recommendation', 'expectedImpact'],
              },
            },
            nextActions: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['reportTitle', 'measuredObservations', 'aiSuggestions', 'nextActions'],
        },
      },
    });

    res.json({ result: parseJsonResponse(response.text, null) });
  } catch (error) {
    handleGeminiError(res, error, 'Growth Report');
  }
});

async function startServer() {
  const httpServer = http.createServer(app);

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`SUPER AI YOUTUBE (Zero-Cost Mode) running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
