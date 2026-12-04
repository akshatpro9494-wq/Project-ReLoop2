import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';
import { createRequestId } from '../security/rateLimit.ts';

const classifyInputSchema = z.object({
  consentGranted: z.literal(true),
  description: z.string().trim().max(1000).optional(),
  imageBase64: z.string().max(4_000_000).optional(),
  mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']).optional(),
});

export interface ClassifyResult {
  status: number;
  body: Record<string, unknown>;
}

export async function handleAiClassify(rawBody: unknown): Promise<ClassifyResult> {
  const requestId = createRequestId();
  const parsed = classifyInputSchema.safeParse(rawBody);
  if (!parsed.success) {
    return {
      status: 400,
      body: {
        ok: false,
        requestId,
        code: 'INVALID_INPUT',
        message: 'Explicit user consent and valid item description or image are required.',
      },
    };
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return {
      status: 503,
      body: {
        ok: false,
        requestId,
        code: 'GEMINI_NOT_CONFIGURED',
        message:
          'Optional Gemini AI assistance is not configured in this environment. You can continue filling out item details manually.',
      },
    };
  }

  const { description, imageBase64, mimeType } = parsed.data;
  if (!description && !imageBase64) {
    return {
      status: 400,
      body: {
        ok: false,
        requestId,
        code: 'EMPTY_INPUT',
        message: 'Provide either a photo or a brief text description to get suggestions.',
      },
    };
  }

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (imageBase64 && mimeType) {
      parts.push({
        inlineData: {
          mimeType,
          data: imageBase64,
        },
      });
    }
    parts.push({
      text: `You are assisting a citizen in Jabalpur, India using the ReLoop circular economy platform. Suggest the most likely service category (recycle, e-waste, donate, repair, exchange, or sell-scrap), primary material category, concise title, clean listing description, and any missing details the user should clarify. NEVER claim electrical safety, battery safety, guaranteed resale value, or verified weight. User notes: ${description || 'Analyze attached item photo.'}`,
    });

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      contents: { parts },
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestedServiceCategory: {
              type: Type.STRING,
              enum: ['recycle', 'e-waste', 'donate', 'repair', 'exchange', 'sell-scrap'],
            },
            suggestedMaterial: { type: Type.STRING },
            suggestedTitle: { type: Type.STRING },
            suggestedDescription: { type: Type.STRING },
            missingInfoPrompt: { type: Type.STRING },
            safetyReminder: { type: Type.STRING },
          },
          required: [
            'suggestedServiceCategory',
            'suggestedMaterial',
            'suggestedTitle',
            'suggestedDescription',
          ],
        },
      },
    });

    const text = (response.text ?? '{}').trim();
    const suggestion = JSON.parse(text) as Record<string, unknown>;

    return {
      status: 200,
      body: {
        ok: true,
        requestId,
        suggestion,
        disclaimer:
          'AI suggestions are advisory only and do not verify electrical/battery safety, material weight, or market price.',
      },
    };
  } catch {
    return {
      status: 502,
      body: {
        ok: false,
        requestId,
        code: 'AI_UPSTREAM_ERROR',
        message: 'Unable to generate AI suggestions right now. Please enter details manually.',
      },
    };
  }
}
