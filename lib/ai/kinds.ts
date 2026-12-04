/* AI 만들기에서 화면과 서버가 같이 쓰는 이름들 — zod 없이 가볍게 둡니다 */

import type { Question } from '../types';

/** AI 로 만들 수 있는 유형 (presets.ts 의 id 와 같습니다) */
export const AI_KINDS = ['cho', 'emoji', 'sym', 'text', 'choice', 'song', 'relay'] as const;
export type AiKind = (typeof AI_KINDS)[number];
export const isAiKind = (v: unknown): v is AiKind => AI_KINDS.includes(v as AiKind);

export const LEVELS = { easy: '쉬움', normal: '보통', hard: '어려움' } as const;
export type Level = keyof typeof LEVELS;

/** /api/ai/questions 가 돌려주는 것 */
export type AiResponse = {
  items: Partial<Question>[];
  /** 검사에서 걸렸거나 이미 있는 정답이라 뺀 수 */
  dropped: number;
  /** 라운드째 만들 때 AI 가 지은 이름과 하는 방법 */
  round?: { t: string; how: string };
  /** 오늘 남은 횟수 */
  left: number;
};
