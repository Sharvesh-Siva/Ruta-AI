import { GoogleGenAI, ThinkingLevel, Schema } from '@google/genai';
import { z } from 'zod';

const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 25;
const requestLog = new Map<string, number[]>();

export function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const timestamps = (requestLog.get(clientKey) ?? []).filter(
    (t) => now - t < RATE_WINDOW_MS
  );
  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = timestamps[0] ?? now;
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((RATE_WINDOW_MS - (now - oldest)) / 1000)),
    };
  }
  timestamps.push(now);
  requestLog.set(clientKey, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

export function getClientIp(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return headers.get('x-real-ip') ?? 'local-session';
}

export function sanitizeUntrustedText(text: string, maxLength: number): string {
  return text.replace(/<\/?untrusted_[^>]*>/gi, '[tag]').trim().slice(0, maxLength);
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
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

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error('AI request timed out')), timeoutMs);
  });
  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export interface GatewayResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
  unavailableReason?: 'missing_key' | 'timeout' | 'rate_limited' | 'schema_error' | 'upstream_error';
}

export async function callStructuredGemini<T>(params: {
  promptVersion: string;
  systemInstruction: string;
  userPrompt: string;
  responseSchema: Schema;
  zodSchema: z.ZodType<T>;
  timeoutMs?: number;
  maxRetries?: number;
}): Promise<GatewayResult<T>> {
  const ai = getGeminiClient();
  if (!ai) {
    return {
      ok: false,
      unavailableReason: 'missing_key',
      error: 'GEMINI_API_KEY is not configured in server secrets.',
    };
  }

  const maxRetries = params.maxRetries ?? 2;
  const timeoutMs = params.timeoutMs ?? 18_000;
  let lastError = 'Unknown AI gateway failure';
  let lastReason: GatewayResult<T>['unavailableReason'] = 'upstream_error';

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: params.userPrompt,
          config: {
            systemInstruction: params.systemInstruction,
            responseMimeType: 'application/json',
            responseSchema: params.responseSchema,
            thinkingConfig: {
              thinkingLevel: ThinkingLevel.LOW,
            },
          },
        }),
        timeoutMs
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        lastError = `Empty response from model (${params.promptVersion})`;
        lastReason = 'schema_error';
      } else {
        const parsedJson = JSON.parse(rawText);
        const validated = params.zodSchema.safeParse(parsedJson);
        if (validated.success) {
          return { ok: true, data: validated.data };
        }
        lastError = `Output validation failed (${params.promptVersion}): ${validated.error.issues
          .map((i) => i.message)
          .slice(0, 3)
          .join('; ')}`;
        lastReason = 'schema_error';
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unexpected gateway error';
      lastError = message;
      const lower = message.toLowerCase();
      if (lower.includes('429') || lower.includes('resource_exhausted') || lower.includes('quota')) {
        lastReason = 'rate_limited';
        break;
      }
      if (lower.includes('401') || lower.includes('403') || lower.includes('api key')) {
        lastReason = 'missing_key';
        break;
      }
      lastReason = lower.includes('timed out') ? 'timeout' : 'upstream_error';
    }

    if (attempt < maxRetries) {
      const backoffMs = 450 * Math.pow(2, attempt);
      await new Promise((r) => setTimeout(r, backoffMs));
    }
  }

  console.error(`[AI Gateway][${params.promptVersion}] failed: ${lastError}`);
  return {
    ok: false,
    unavailableReason: lastReason,
    error: lastError,
  };
}
