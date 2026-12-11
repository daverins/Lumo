import { GoogleGenAI } from '@google/genai';
import express from 'express';
import type { Request, Response } from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { registerPaystackRoutes } from './server/paystack.ts';
import { registerSponsorPosterRoutes } from './server/sponsors.ts';
import { registerStripeRoutes } from './server/stripe.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type VoiceStyle = 'girl' | 'boy';
type VoiceMood = 'friendly' | 'excited' | 'gentle';

interface VoicePersonaConfig {
  voiceName: 'Kore' | 'Puck';
  styles: Record<VoiceMood, string>;
}

const VOICE_PERSONAS: Record<VoiceStyle, VoicePersonaConfig> = {
  girl: {
    voiceName: 'Kore',
    styles: {
      friendly:
        'Warm, bright, natural young female kids learning guide with clear crisp enunciation and cheerful conversational warmth, like a friendly children learning companion',
      excited:
        'Joyful, enthusiastic, natural young female kids learning guide cheering warmly with crisp clear enunciation and authentic excitement',
      gentle:
        'Kind, patient, reassuring young female kids tutor speaking gently with a warm smile and clear friendly enunciation',
    },
  },
  boy: {
    voiceName: 'Puck',
    styles: {
      friendly:
        'Warm, upbeat, natural young male kids learning buddy with clear crisp enunciation and cheerful explorer warmth',
      excited:
        'Joyful, enthusiastic, natural young male kids learning buddy cheering warmly with crisp clear enunciation and lively energy',
      gentle:
        'Kind, patient, reassuring young male kids learning buddy speaking gently with a warm smile and clear friendly enunciation',
    },
  },
};

const MAX_TEXT_LENGTH = 320;
const MAX_CACHE_ENTRIES = 200;
const MAX_TTS_RATE_BUCKETS = 1_000;
const MAX_CONCURRENT_TTS = 6;
const TTS_UPSTREAM_TIMEOUT_MS = 15_000;

const wavCache = new Map<string, Buffer>();
const inFlightTts = new Map<string, Promise<Buffer>>();
const ttsIpBuckets = new Map<string, number[]>();

let sharedTtsClient: GoogleGenAI | null = null;
let rateLimitedUntil = 0;

function isTtsIpRateLimited(ip: string): boolean {
  const now = Date.now();
  const key = ip || 'unknown';
  const recent = (ttsIpBuckets.get(key) ?? []).filter((ts) => now - ts < 60_000);
  if (recent.length >= 30) {
    ttsIpBuckets.set(key, recent);
    return true;
  }
  recent.push(now);
  ttsIpBuckets.delete(key);
  ttsIpBuckets.set(key, recent);
  while (ttsIpBuckets.size > MAX_TTS_RATE_BUCKETS) {
    const oldest = ttsIpBuckets.keys().next().value;
    if (oldest === undefined) break;
    ttsIpBuckets.delete(oldest);
  }
  return false;
}

function parseRetryDelaySeconds(message: string): number {
  const secMatch = message.match(/"retryDelay"\s*:\s*"(\d+)s"/i);
  if (secMatch) {
    const parsed = Number(secMatch[1]);
    if (Number.isFinite(parsed) && parsed > 0) {
      return Math.min(21_600, Math.max(30, parsed));
    }
  }
  if (/per\s*day|PerDay/i.test(message)) {
    return 900;
  }
  return 60;
}

function getTtsClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  if (!sharedTtsClient) {
    // speechMetadata and speechConfig require v1beta on @google/genai >= 3.0.0
    sharedTtsClient = new GoogleGenAI({
      apiKey,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return sharedTtsClient;
}

function getCachedWav(key: string): Buffer | undefined {
  const existing = wavCache.get(key);
  if (!existing) return undefined;
  // Refresh LRU recency
  wavCache.delete(key);
  wavCache.set(key, existing);
  return existing;
}

function setCachedWav(key: string, audio: Buffer): void {
  if (wavCache.has(key)) {
    wavCache.delete(key);
  }
  wavCache.set(key, audio);
  while (wavCache.size > MAX_CACHE_ENTRIES) {
    const oldestKey = wavCache.keys().next().value;
    if (oldestKey === undefined) break;
    wavCache.delete(oldestKey);
  }
}

function sanitizeSpeechText(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const cleaned = raw
    .replace(/[\x00-\x1f\x7f]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!cleaned) return null;
  return cleaned.slice(0, MAX_TEXT_LENGTH);
}

function parseVoiceStyle(raw: unknown): VoiceStyle {
  return raw === 'boy' ? 'boy' : 'girl';
}

function parseVoiceMood(raw: unknown): VoiceMood {
  if (raw === 'excited' || raw === 'gentle') return raw;
  return 'friendly';
}

async function synthesizeSpeechWav(
  text: string,
  voiceStyle: VoiceStyle,
  mood: VoiceMood
): Promise<Buffer> {
  const cacheKey = `${voiceStyle}|${mood}|${text}`;
  const cached = getCachedWav(cacheKey);
  if (cached) return cached;

  const existingPromise = inFlightTts.get(cacheKey);
  if (existingPromise) return existingPromise;

  if (inFlightTts.size >= MAX_CONCURRENT_TTS) {
    const err = new Error('Voice synthesis is temporarily busy.');
    (err as Error & { statusCode?: number; code?: string; retryAfterSeconds?: number }).statusCode = 429;
    (err as Error & { statusCode?: number; code?: string; retryAfterSeconds?: number }).code = 'TTS_RATE_LIMITED';
    (err as Error & { statusCode?: number; code?: string; retryAfterSeconds?: number }).retryAfterSeconds = 5;
    throw err;
  }

  const now = Date.now();
  if (now < rateLimitedUntil) {
    const retryAfterSeconds = Math.max(1, Math.ceil((rateLimitedUntil - now) / 1000));
    const err = new Error('Voice quota cooldown active.');
    (err as Error & { statusCode?: number; code?: string; retryAfterSeconds?: number }).statusCode = 429;
    (err as Error & { statusCode?: number; code?: string; retryAfterSeconds?: number }).code = 'TTS_RATE_LIMITED';
    (err as Error & { statusCode?: number; code?: string; retryAfterSeconds?: number }).retryAfterSeconds =
      retryAfterSeconds;
    throw err;
  }

  const client = getTtsClient();
  if (!client) {
    const err = new Error('Voice service is not configured on the server.');
    (err as Error & { statusCode?: number; code?: string }).statusCode = 503;
    (err as Error & { statusCode?: number; code?: string }).code = 'TTS_NOT_CONFIGURED';
    throw err;
  }

  const persona = VOICE_PERSONAS[voiceStyle];
  const stylePrompt = persona.styles[mood];

  const task = (async () => {
    let timeoutHandle: ReturnType<typeof setTimeout> | null = null;
    const response = await Promise.race([
      client.models.generateContent({
        model: 'gemini-3.8-flash-lite-tts',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text,
                speechMetadata: {
                  style: stylePrompt,
                },
              },
            ],
          },
        ],
        config: {
          responseModalities: ['AUDIO'],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: persona.voiceName,
              },
            },
          },
        },
      }),
      new Promise<never>((_resolve, reject) => {
        timeoutHandle = setTimeout(() => {
          const err = new Error('Speech engine timed out.');
          (err as Error & { statusCode?: number }).statusCode = 504;
          reject(err);
        }, TTS_UPSTREAM_TIMEOUT_MS);
      }),
    ]).finally(() => {
      if (timeoutHandle !== null) {
        clearTimeout(timeoutHandle);
      }
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio || typeof base64Audio !== 'string') {
      const err = new Error('Speech engine returned empty audio.');
      (err as Error & { statusCode?: number }).statusCode = 502;
      throw err;
    }

    const wavBuffer = Buffer.from(base64Audio, 'base64');
    if (wavBuffer.length < 44) {
      const err = new Error('Speech engine returned invalid audio.');
      (err as Error & { statusCode?: number }).statusCode = 502;
      throw err;
    }

    setCachedWav(cacheKey, wavBuffer);
    return wavBuffer;
  })();

  inFlightTts.set(cacheKey, task);
  try {
    return await task;
  } finally {
    inFlightTts.delete(cacheKey);
  }
}

function resolveServerPort(): number {
  const envPort = Number(process.env.PORT);
  if (Number.isInteger(envPort) && envPort > 0 && envPort < 65536) {
    return envPort;
  }
  const portFlagIdx = process.argv.indexOf('--port');
  if (portFlagIdx !== -1) {
    const cliPort = Number(process.argv[portFlagIdx + 1]);
    if (Number.isInteger(cliPort) && cliPort > 0 && cliPort < 65536) {
      return cliPort;
    }
  }
  return 3000;
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  const PORT = resolveServerPort();

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use((_req: Request, res: Response, next: express.NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self)');
    next();
  });
  registerPaystackRoutes(app);
  registerStripeRoutes(app);
  registerSponsorPosterRoutes(app);
  app.use('/api', express.json({ limit: '16kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/tts', async (req: Request, res: Response) => {
    const rawBody = req.body;
    const body =
      typeof rawBody === 'object' && rawBody !== null && !Array.isArray(rawBody)
        ? (rawBody as Record<string, unknown>)
        : undefined;
    const text = sanitizeSpeechText(body?.text);
    if (!text) {
      res.status(400).json({ error: 'Please provide non-empty text to speak.' });
      return;
    }

    const voiceStyle = parseVoiceStyle(body?.voiceStyle);
    const mood = parseVoiceMood(body?.mood);

    try {
      const cacheKey = `${voiceStyle}|${mood}|${text}`;
      const wasCached = wavCache.has(cacheKey);
      if (!wasCached && isTtsIpRateLimited(req.ip ?? 'unknown')) {
        res.status(200).json({
          mode: 'browser-fallback',
          code: 'TTS_RATE_LIMITED',
          retryAfterSeconds: 30,
        });
        return;
      }
      const wavBuffer = await synthesizeSpeechWav(text, voiceStyle, mood);

      res
        .status(200)
        .set({
          'Content-Type': 'audio/wav',
          'Content-Length': String(wavBuffer.length),
          'Cache-Control': 'private, max-age=3600',
          'X-Content-Type-Options': 'nosniff',
          'X-Voice-Cache': wasCached ? 'HIT' : 'MISS',
        })
        .send(wavBuffer);
    } catch (error) {
      const errObj = error as {
        status?: number;
        statusCode?: number;
        code?: string;
        retryAfterSeconds?: number;
        message?: string;
      };
      const rawMessage = errObj?.message || '';
      const isQuotaError =
        errObj?.statusCode === 429 ||
        errObj?.status === 429 ||
        errObj?.code === 'TTS_RATE_LIMITED' ||
        /RESOURCE_EXHAUSTED|quota|429/i.test(rawMessage);

      if (isQuotaError) {
        const retryAfterSeconds =
          typeof errObj?.retryAfterSeconds === 'number'
            ? errObj.retryAfterSeconds
            : parseRetryDelaySeconds(rawMessage);
        if (errObj?.code !== 'TTS_RATE_LIMITED') {
          rateLimitedUntil = Date.now() + retryAfterSeconds * 1000;
          console.log(
            `[TTS] Gemini TTS quota cooldown active for ${retryAfterSeconds}s; using built-in clear human voice.`
          );
        }
        res.status(200).json({
          mode: 'browser-fallback',
          code: 'TTS_RATE_LIMITED',
          retryAfterSeconds,
        });
        return;
      }

      const status =
        typeof errObj?.statusCode === 'number'
          ? errObj.statusCode
          : typeof errObj?.status === 'number'
            ? errObj.status
            : 502;

      if (status === 503) {
        res.status(200).json({
          mode: 'browser-fallback',
          code: errObj?.code || 'TTS_NOT_CONFIGURED',
          retryAfterSeconds: 45,
        });
        return;
      }

      console.log('[TTS] Upstream neural TTS unavailable; using built-in clear human voice.');
      res.status(200).json({
        mode: 'browser-fallback',
        code: 'TTS_UPSTREAM_ERROR',
        retryAfterSeconds: 30,
      });
    }
  });

  app.all('/api/{*splat}', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  app.use(
    '/api',
    (
      err: { status?: number; type?: string },
      _req: Request,
      res: Response,
      next: express.NextFunction
    ) => {
      if (err && (err.type === 'entity.parse.failed' || err.status === 400)) {
        res.status(400).json({ error: 'Invalid JSON request body.' });
        return;
      }
      if (err && err.type === 'entity.too.large') {
        res.status(413).json({ error: 'Request payload is too large.' });
        return;
      }
      if (err) {
        res.status(500).json({ error: 'Unexpected server error.' });
        return;
      }
      next();
    }
  );

  let viteServer: { close: () => Promise<void> } | null = null;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        ws: { server: httpServer },
        hmr: !disableHmr,
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    viteServer = vite;
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distDir, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('/assets/{*splat}', (_req: Request, res: Response) => {
      res.status(404).type('text/plain').send('Asset not found.');
    });
    app.get('/src/assets/{*splat}', (_req: Request, res: Response) => {
      res.status(404).type('text/plain').send('Asset not found.');
    });
    app.get('/{*splat}', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  let shuttingDown = false;
  const shutdown = () => {
    if (shuttingDown) return;
    shuttingDown = true;
    httpServer.close(() => {
      void (viteServer ? viteServer.close() : Promise.resolve()).finally(() => {
        process.exit(0);
      });
    });
    setTimeout(() => process.exit(0), 1500).unref();
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Lumo server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Lumo server:', err);
  process.exit(1);
});
