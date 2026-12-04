/* 라운드 종류 — 두 가지뿐입니다.
   - 자유(기본): 문제(글, 초성, 이모티콘, 기호), 보기, 정답 같은 블록을 마음대로 쌓아 문제를 만듭니다.
     초성 · 이모티콘 · 상식 같은 '유형' 은 블록을 미리 채워 주는 예시일 뿐입니다 (components/editor/presets.ts).
   - 노래: 문제마다 유튜브 링크가 있고, 진행 화면에 노래 막대가 뜹니다.
   예전 문제집에는 종류가 적혀 있지 않으므로, 노래 문제가 많은 라운드를 노래 라운드로 봅니다. */

import type { Question, Round } from './types';

export type RoundKind = 'free' | 'song';

/** 블록 이름 — components/editor/blocks.ts 의 BlockId 와 같습니다 */
export type KindBlock = 'tag' | 'main' | 'song' | 's' | 'opts' | 'roles' | 'full' | 'list' | 'a' | 'note';

export const KIND_NAMES: Record<RoundKind, string> = { free: '문제', song: '노래' };

/** 저장된 값 — 노래만 적습니다. 예전에 적어 둔 다른 값(cho 등)은 자유 라운드로 봅니다 */
export const isRoundKind = (v: unknown): v is 'song' => v === 'song';

/** 블록이 문제에 있는지 — blocks.ts 의 has 와 같은 규칙 */
export function hasBlock(q: Question, b: KindBlock): boolean {
  switch (b) {
    case 'main':
      return q.k !== undefined || q.g !== undefined || q.q !== undefined;
    case 'song':
      return q.yt !== undefined;
    default:
      return q[b] !== undefined;
  }
}

/** 라운드 종류. 문제가 없으면 null(게임 한 장) */
export function roundKind(r: Round): RoundKind | null {
  const qs = r.q || [];
  if (!qs.length) return null;
  if (r.kind === 'song') return 'song';
  const songs = qs.filter((q) => q.yt !== undefined).length;
  return songs * 2 > qs.length ? 'song' : 'free';
}

/** 이 종류에서 넣을 수 있는 블록. 노래 라운드의 노래 블록은 빼지 못합니다 */
const ALLOWED: Record<RoundKind, KindBlock[]> = {
  free: ['tag', 'main', 's', 'opts', 'full', 'list', 'a', 'note'],
  song: ['tag', 'song', 'main', 's', 'a', 'note'],
};
export const FIXED: Record<RoundKind, KindBlock[]> = { free: [], song: ['song'] };

export const allowedBlocks = (k: RoundKind) => new Set(ALLOWED[k]);

/** 이 종류에 없는데 예전부터 남아 있는 블록 (예전 '역할 나누기' 등) */
export const strayBlocks = (k: RoundKind, q: Question): KindBlock[] =>
  (Object.keys(BLOCK_KEYS) as KindBlock[]).filter((b) => hasBlock(q, b) && !ALLOWED[k].includes(b));

const BLOCK_KEYS: Record<KindBlock, (keyof Question)[]> = {
  tag: ['tag'],
  main: ['k', 'g', 'size', 'q'],
  song: ['yt', 'ys', 'art', 'artText'],
  s: ['s'],
  opts: ['opts'],
  roles: ['roles'],
  full: ['full'],
  list: ['list'],
  a: ['a'],
  note: ['note'],
};

/** 라운드 종류를 바꿀 때 문제를 맞춥니다 — 노래가 되면 링크 칸을 넣고, 자유가 되면 링크 칸을 뺍니다 */
export function fitToKind(q: Question, k: RoundKind): Question {
  const n = { ...q };
  if (k === 'song' && n.yt === undefined) n.yt = '';
  if (k === 'free') for (const key of BLOCK_KEYS.song) delete n[key];
  return n;
}

/** 자유 라운드로 바꾸면 사라지는 노래 링크 수 */
export const lostLinks = (qs: Question[]) => qs.filter((q) => !!q.yt).length;
