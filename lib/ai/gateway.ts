import { GoogleGenAI, ThinkingLevel, Schema } from '@google/genai';
import { z } from 'zod';

const RATE_WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 25;
const MAX_RATE_BUCKETS = 2000;
const requestLog = new Map<string, number[]>();

function pruneExpiredBuckets(now: number, windowMs: number) {
  for (const [key, tsList] of requestLog.entries()) {
    const active = tsList.filter((t) => now - t < windowMs);
    if (active.length === 0) {
      requestLog.delete(key);
    } else {
      requestLog.set(key, active);
    }
  }
  while (requestLog.size >= MAX_RATE_BUCKETS) {
    const oldestKey = requestLog.keys().next().value;
    if (!oldestKey) break;
    requestLog.delete(oldestKey);
  }
}

export function checkRateLimit(
  clientKey: string,
  maxRequests = MAX_REQUESTS_PER_WINDOW,
  windowMs = RATE_WINDOW_MS
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  if (requestLog.size >= MAX_RATE_BUCKETS) {
    pruneExpiredBuckets(now, windowMs);
  }

  const timestamps = (requestLog.get(clientKey) ?? []).filter(
    (t) => now - t < windowMs
  );
  if (timestamps.length >= maxRequests) {
    const oldest = timestamps[0] ?? now;
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((windowMs - (now - oldest)) / 1000)),
    };
  }
  timestamps.push(now);
  requestLog.set(clientKey, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

export function resetRateLimiterForTests() {
  requestLog.clear();
}

/**
 * Extracts a client rate-limit key while resisting trivial client-spoofed leftmost
 * X-Forwarded-For chains by preferring x-real-ip or the rightmost trusted proxy hop.
 */
export function getClientIp(input: Headers | { headers: Headers }): string {
  const headers = input instanceof Headers ? input : input.headers;
  const realIp = headers.get('x-real-ip')?.trim();
  if (realIp) return realIp.slice(0, 64);

  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const hops = forwarded
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (hops.length > 0) {
      return hops[hops.length - 1].slice(0, 64);
    }
  }
  return 'local-session';
}

/**
 * Sanitizes untrusted student input against prompt delimiter breakouts and control characters.
 */
export function sanitizeUntrustedText(text: string, maxLength: number): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/<\/?untrusted_[^>]*>/gi, '[tag]')
    .replace(/<\/?(system|instruction|prompt|rubric|assistant|developer)[^>]*>/gi, '[tag]')
    .trim()
    .slice(0, maxLength);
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
