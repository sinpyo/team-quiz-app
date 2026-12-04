/* Gemini 부르기 (서버에서만). 키는 GEMINI_API_KEY, 모델은 GEMINI_MODEL 로 바꿀 수 있습니다. */

import { ApiError, GoogleGenAI } from '@google/genai';

import { SYSTEM, userPrompt, type AiRequest } from './prompt';
import { jsonSchemaFor } from './shape';

export const DEFAULT_MODEL = 'gemini-3.5-flash';
export const aiModel = () => process.env.GEMINI_MODEL || DEFAULT_MODEL;
export const aiReady = () => !!process.env.GEMINI_API_KEY;

let client: GoogleGenAI | null = null;

export class AiBusy extends Error {}

/** 문제 묶음을 받아 JSON 그대로 돌려줍니다. 검사는 부르는 쪽에서 합니다 */
export async function askGemini(r: AiRequest, model = aiModel()): Promise<unknown> {
  client ??= new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  try {
    const res = await client.models.generateContent({
      model,
      contents: userPrompt(r),
      config: {
        systemInstruction: SYSTEM,
        responseMimeType: 'application/json',
        responseJsonSchema: jsonSchemaFor(r.kind, !r.round),
        temperature: 0.9,
        abortSignal: AbortSignal.timeout(45_000),
      },
    });
    return JSON.parse(res.text ?? '');
  } catch (e) {
    // 무료 한도를 넘으면 429 — 요금이 나가지 않고 잠시 막힐 뿐입니다
    if (e instanceof ApiError && (e.status === 429 || e.status === 503)) throw new AiBusy();
    throw e;
  }
}
