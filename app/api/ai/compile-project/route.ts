import { NextRequest, NextResponse } from 'next/server';
import { Type } from '@google/genai';
import { z } from 'zod';
import {
  callStructuredGemini,
  checkRateLimit,
  getClientIp,
  sanitizeUntrustedText,
} from '@/lib/ai/gateway';
import { PROJECT_TEMPLATES } from '@/lib/data/projects';
import {
  BudgetTierSchema,
  CareerIdSchema,
  ProjectAdaptationSchema,
} from '@/lib/types/domain';

const RequestSchema = z.object({
  careerId: CareerIdSchema,
  durationDays: z.number().int().min(3).max(60),
  budgetTier: BudgetTierSchema,
  equipment: z.array(z.string().max(100)).max(15),
  learningGoal: z.string().max(400).optional(),
});

export async function POST(req: NextRequest) {
  const ip = getClientIp(req.headers);
  const limit = checkRateLimit(ip);
  if (!limit.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Retry in ${limit.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON request body.' }, { status: 400 });
  }

  const parsed = RequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid project constraint inputs.' }, { status: 400 });
  }

  const template = PROJECT_TEMPLATES[parsed.data.careerId];
  const safeGoal = sanitizeUntrustedText(parsed.data.learningGoal ?? '', 400);

  const userPrompt = `Adapt this curated project template to the student's strict constraints.
Template: ${template.title}
Base Objective: ${template.objective}
Target Duration: ${parsed.data.durationDays} days
Budget Tier: ${parsed.data.budgetTier} ($0 if zero)
Available Equipment: ${parsed.data.equipment.join(', ') || 'Browser-only laptop'}
<untrusted_learning_goal>${safeGoal}</untrusted_learning_goal>

Tasks to adapt (keep exact taskId values):
${template.tasks.map((t) => `- ${t.id}: ${t.title} (${t.estimatedMinutes}m) -> ${t.instructions}`).join('\n')}

Safety rules:
- Never introduce AC mains power, hazardous chemicals, or paid cloud subscriptions if budgetTier is zero.
- If physical hardware is missing, adapt instructions to use safe browser simulators (like Wokwi for ESP32).
- Keep all taskIds exact and realistic.`;

  const aiResult = await callStructuredGemini({
    promptVersion: 'prompt-project-compiler-v1',
    systemInstruction:
      'You are a constrained project compiler for Ruta AI. Adapt curated project tasks safely to student budget, time, and equipment without inventing unavailable gear.',
    userPrompt,
    zodSchema: ProjectAdaptationSchema,
    responseSchema: {
      type: Type.OBJECT,
      properties: {
        adaptedObjective: { type: Type.STRING },
        scopeChanges: { type: Type.ARRAY, items: { type: Type.STRING } },
        taskAdjustments: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              taskId: { type: Type.STRING },
              adjustedInstructions: { type: Type.STRING },
              adjustedMinutes: { type: Type.INTEGER },
            },
            required: ['taskId', 'adjustedInstructions', 'adjustedMinutes'],
          },
        },
      },
      required: ['adaptedObjective', 'scopeChanges', 'taskAdjustments'],
    },
  });

  if (aiResult.ok && aiResult.data) {
    return NextResponse.json({
      adaptationMode: 'ai',
      adaptation: aiResult.data,
    });
  }

  return NextResponse.json({
    adaptationMode: 'fallback',
    fallbackReason: aiResult.error ?? 'AI compiler unavailable',
    adaptation: null,
  });
}
