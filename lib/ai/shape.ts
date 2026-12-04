/* AI 가 만드는 문제의 모양 — 유형마다 꼭 필요한 값만 받습니다.
   같은 틀을 Gemini 에게 'JSON 틀'로 주고, 받은 뒤에는 zod 로 한 번 더 검사합니다.
   틀에 맞지 않거나 검사에서 걸린 문제는 빼고, 몇 개를 뺐는지 알려줍니다. */

import { z } from 'zod';

import { choseong, hasHangul } from '../hangul';
import type { Question } from '../types';

import { type AiKind } from './kinds';

export * from './kinds';

const s = (max: number) => z.string().trim().min(1).max(max);
const note = z.string().trim().max(120).optional();

/** 유형마다 받는 값. describe 는 Gemini 에게 가는 설명입니다 */
const ITEM = {
  cho: z.object({
    a: s(20).describe('정답. 한글로 된 2~8글자 단어나 짧은 이름 (영화·노래·음식·속담 등)'),
    note: note.describe('정답을 공개할 때 덧붙일 한 줄 (선택)'),
  }),
  emoji: z.object({
    emoji: s(16).describe('정답을 떠올리게 하는 이모티콘 2~4개. 글자 없이 이모티콘만'),
    a: s(30).describe('정답'),
    note: note.describe('이모티콘 풀이 한 줄 (선택)'),
  }),
  sym: z.object({
    g: s(8).describe('화면에 크게 띄울 기호나 짧은 글자 (예: lb, ㎡, ♨, Ω)'),
    a: s(30).describe('그 기호가 뜻하는 것'),
    note: note.describe('덧붙임 한 줄 (선택)'),
  }),
  text: z.object({
    q: s(120).describe('문제 문장. 한 문장, 소리 내 읽기 좋게'),
    a: s(40).describe('정답. 짧게'),
    note: note.describe('정답을 공개할 때 덧붙일 한 줄 (선택)'),
  }),
  choice: z.object({
    q: s(120).describe('문제 문장'),
    opts: z.array(s(30)).min(3).max(4).describe('보기 3~4개. 정답이 꼭 들어 있어야 함'),
    a: s(30).describe('정답. 보기 중 하나와 글자까지 똑같이'),
  }),
  song: z.object({
    title: s(40).describe('노래 제목 (실제로 있는 노래만)'),
    artist: s(30).describe('가수'),
  }),
  relay: z.object({
    full: s(400).describe('진행자가 나눠 읽을 긴 문제. 3~5문장, 앞부분은 어렵고 뒤로 갈수록 쉬운 힌트'),
    a: s(30).describe('정답'),
    note: note.describe('덧붙임 한 줄 (선택)'),
  }),
} satisfies Record<AiKind, z.ZodObject>;

type Item<K extends AiKind> = z.infer<(typeof ITEM)[K]>;

/** 한 번에 받는 묶음 — 라운드째 만들 때는 라운드 이름과 하는 방법도 받습니다 */
export function batchSchema(kind: AiKind, withRound: boolean) {
  const items = z.array(ITEM[kind]).describe('문제 목록');
  return withRound
    ? z.object({
        round: z.object({
          t: s(24).describe('라운드 이름. 짧고 재미있게'),
          how: s(120).describe('하는 방법 한두 문장'),
        }),
        items,
      })
    : z.object({ items });
}

/** Gemini 에게 줄 JSON 틀 — Gemini 가 모르는 칸은 빼 둡니다 */
export function jsonSchemaFor(kind: AiKind, withRound: boolean): unknown {
  const strip = (v: unknown): unknown => {
    if (Array.isArray(v)) return v.map(strip);
    if (v && typeof v === 'object') {
      const o: Record<string, unknown> = {};
      for (const [k, x] of Object.entries(v)) if (k !== '$schema' && k !== 'additionalProperties') o[k] = strip(x);
      return o;
    }
    return v;
  };
  return strip(z.toJSONSchema(batchSchema(kind, withRound)));
}

const EMOJI_ONLY = /^(?:\p{Extended_Pictographic}|\p{Emoji_Component}|\p{Emoji_Modifier}|‍|️|\s)+$/u;
const norm = (v: string) => v.replace(/\s+/g, '').toLowerCase();

/** 받은 한 문제를 검사해서 문제 블록 값으로 바꿉니다. 쓸 수 없으면 null */
export function toQuestion(kind: AiKind, raw: unknown): Partial<Question> | null {
  const r = ITEM[kind].safeParse(raw);
  if (!r.success) return null;
  const v = r.data;
  switch (kind) {
    case 'cho': {
      const x = v as Item<'cho'>;
      if (!hasHangul(x.a)) return null;
      return { k: 'cho', g: choseong(x.a), a: x.a, note: x.note ?? '' };
    }
    case 'emoji': {
      const x = v as Item<'emoji'>;
      if (!EMOJI_ONLY.test(x.emoji) || !/\p{Extended_Pictographic}/u.test(x.emoji)) return null;
      return { k: 'emoji', g: x.emoji.replace(/\s+/g, ''), a: x.a, note: x.note ?? '' };
    }
    case 'sym': {
      const x = v as Item<'sym'>;
      return { k: 'sym', g: x.g, a: x.a, note: x.note ?? '' };
    }
    case 'text': {
      const x = v as Item<'text'>;
      return { q: x.q, a: x.a, note: x.note ?? '' };
    }
    case 'choice': {
      const x = v as Item<'choice'>;
      const hit = x.opts.find((o) => norm(o) === norm(x.a));
      if (!hit) return null;
      if (new Set(x.opts.map(norm)).size !== x.opts.length) return null;
      return { q: x.q, opts: x.opts, a: hit };
    }
    case 'song': {
      const x = v as Item<'song'>;
      return { yt: '', a: `${x.artist} — ${x.title}` };
    }
    case 'relay': {
      const x = v as Item<'relay'>;
      return { full: x.full, a: x.a, note: x.note ?? '' };
    }
  }
}

/** 이미 있는 정답과 겹치는지 — 띄어쓰기 · 대소문자는 무시합니다 */
export const answerKey = (q: Partial<Question>) => norm(q.a || q.g || q.q || '');

