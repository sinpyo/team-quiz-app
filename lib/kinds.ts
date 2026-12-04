/* 라운드 유형 — 한 라운드의 문제는 모두 같은 '문제 화면' 을 씁니다.
   정답 모양(한 줄 / 보기 / 여러 줄 / 없음)만 문제마다 고를 수 있습니다.

   예전 문제집에는 유형이 적혀 있지 않으므로, 문제들을 보고 알아냅니다(inferKind).
   기본 문제집의 '상식 퀴즈' 처럼 글 문제 사이에 보기 · 여러 줄 정답이 섞인 라운드도
   '글 문제' 유형 하나로 그대로 들어맞습니다. */

import type { Glyph, Question, Round } from './types';

export type RoundKind = 'cho' | 'emoji' | 'sym' | 'text' | 'song' | 'relay' | 'mission';
export type AnswerForm = 'one' | 'opts' | 'list' | 'none';

/** 블록 이름 — components/editor/blocks.ts 의 BlockId 와 같습니다 */
export type KindBlock = 'tag' | 'glyph' | 'song' | 'q' | 's' | 'opts' | 'roles' | 'full' | 'list' | 'a' | 'note';

export interface KindDef {
  id: RoundKind;
  name: string;
  /** 큰 글자 종류가 정해진 유형 */
  glyph?: Glyph;
  /** 빼지 못하는 블록 */
  fixed: KindBlock[];
  /** 넣고 뺄 수 있는 블록 (정답 쪽 제외) */
  optional: KindBlock[];
  /** 고를 수 있는 정답 모양 — 첫 번째가 기본 */
  answers: AnswerForm[];
}

export const KINDS: KindDef[] = [
  { id: 'cho', name: '초성', glyph: 'cho', fixed: ['glyph'], optional: ['s', 'tag'], answers: ['one', 'none'] },
  { id: 'emoji', name: '이모티콘', glyph: 'emoji', fixed: ['glyph'], optional: ['s', 'q', 'tag'], answers: ['one', 'list', 'none'] },
  { id: 'sym', name: '기호와 글자', glyph: 'sym', fixed: ['glyph'], optional: ['s', 'tag'], answers: ['one', 'none'] },
  { id: 'text', name: '글 문제', fixed: ['q'], optional: ['s', 'tag'], answers: ['one', 'opts', 'list'] },
  { id: 'song', name: '노래', fixed: ['song'], optional: ['s', 'q', 'glyph', 'tag'], answers: ['one'] },
  { id: 'relay', name: '이어 듣기', fixed: ['full'], optional: ['glyph', 's', 'tag'], answers: ['one'] },
  { id: 'mission', name: '미션 화면', fixed: ['glyph'], optional: ['q', 's', 'tag'], answers: ['none'] },
];

export const ANSWER_NAMES: Record<AnswerForm, string> = { one: '한 줄', opts: '보기', list: '여러 줄', none: '없음' };

export const kindDef = (k: RoundKind) => KINDS.find((d) => d.id === k)!;
export const isRoundKind = (v: unknown): v is RoundKind => KINDS.some((d) => d.id === v);

/** 이 문제의 정답 모양 */
export function answerForm(q: Question): AnswerForm {
  if (q.opts !== undefined) return 'opts';
  if (q.list !== undefined) return 'list';
  if (q.a !== undefined) return 'one';
  return 'none';
}

/** 문제 하나를 보고 유형을 짐작합니다. 아무 블록도 없으면 null */
export function kindOfQuestion(q: Question): RoundKind | null {
  if (q.yt !== undefined) return 'song';
  if (q.full !== undefined) return 'relay';
  if (q.k !== undefined || q.g !== undefined) {
    const k = q.k ?? 'cho';
    const form = answerForm(q);
    if (form === 'none') return k === 'cho' ? 'cho' : 'mission';
    return k;
  }
  if (q.q !== undefined || q.opts !== undefined || q.list !== undefined || q.a !== undefined) return 'text';
  return null;
}

/** 문제들을 보고 라운드 유형을 알아냅니다 — 가장 많은 쪽. 문제가 없으면 null(게임 한 장) */
export function inferKind(qs: Question[] | undefined): RoundKind | null {
  if (!qs?.length) return null;
  const n = new Map<RoundKind, number>();
  for (const q of qs) {
    const k = kindOfQuestion(q);
    if (k) n.set(k, (n.get(k) ?? 0) + 1);
  }
  let best: RoundKind | null = null;
  for (const [k, c] of n) if (!best || c > n.get(best)!) best = k;
  return best ?? 'text';
}

/** 라운드 유형 — 적혀 있으면 그것, 없으면 문제를 보고 */
export const roundKind = (r: Round): RoundKind | null => (r.q?.length ? r.kind ?? inferKind(r.q) : null);

/** 이 유형 · 정답 모양에서 쓸 수 있는 블록 */
export function allowedBlocks(k: RoundKind, form: AnswerForm): Set<KindBlock> {
  const d = kindDef(k);
  const s = new Set<KindBlock>([...d.fixed, ...d.optional]);
  if (form === 'one') s.add('a');
  if (form === 'opts') {
    s.add('opts');
    s.add('a');
  }
  if (form === 'list') s.add('list');
  if (form !== 'none') s.add('note');
  return s;
}

/** 블록이 문제에 있는지 — blocks.ts 의 has 와 같은 규칙 */
export function hasBlock(q: Question, b: KindBlock): boolean {
  switch (b) {
    case 'glyph':
      return q.k !== undefined || q.g !== undefined;
    case 'song':
      return q.yt !== undefined;
    default:
      return q[b] !== undefined;
  }
}

const BLOCK_KEYS: Record<KindBlock, (keyof Question)[]> = {
  tag: ['tag'],
  glyph: ['k', 'g', 'size'],
  song: ['yt', 'ys', 'art', 'artText'],
  q: ['q'],
  s: ['s'],
  opts: ['opts'],
  roles: ['roles'],
  full: ['full'],
  list: ['list'],
  a: ['a'],
  note: ['note'],
};
const ALL_BLOCKS = Object.keys(BLOCK_KEYS) as KindBlock[];

/** 유형에 없는 블록이 남아 있는지 (예전 문제집) */
export const strayBlocks = (k: RoundKind, q: Question): KindBlock[] =>
  ALL_BLOCKS.filter((b) => hasBlock(q, b) && !allowedBlocks(k, answerForm(q)).has(b));

/** 빈 블록 하나 넣기 */
function addBlock(q: Question, b: KindBlock, k: RoundKind): Question {
  if (hasBlock(q, b)) return q;
  switch (b) {
    case 'glyph':
      return { ...q, k: kindDef(k).glyph ?? (k === 'relay' || k === 'mission' ? 'emoji' : 'cho'), g: '' };
    case 'song':
      return { ...q, yt: '' };
    case 'opts':
      return { ...q, opts: ['', ''] };
    case 'roles':
      return { ...q, roles: [] };
    case 'list':
      return { ...q, list: [['', '']] };
    default:
      return { ...q, [b]: '' };
  }
}

function dropBlock(q: Question, b: KindBlock): Question {
  const n = { ...q };
  for (const key of BLOCK_KEYS[b]) delete n[key];
  return n;
}

/** 정답 모양 바꾸기 — 정답 글자는 될 수 있는 한 옮깁니다 */
export function setAnswerForm(q: Question, form: AnswerForm): Question {
  let n = { ...q };
  const before = answerForm(q);
  if (before === form) return q;
  const text = q.a || q.list?.map(([, v]) => v).filter(Boolean).join(', ') || '';
  delete n.opts;
  delete n.list;
  delete n.a;
  if (form === 'one') n.a = text;
  if (form === 'opts') {
    n.opts = q.opts ?? (text ? [text, ''] : ['', '']);
    n.a = text;
  }
  if (form === 'list') n.list = q.list ?? [['', text]];
  if (form === 'none') delete n.note;
  else if (before === 'none' && n.note === undefined) n = { ...n, note: '' };
  return n;
}

/** 이 유형의 빈 문제 — 고정 블록과 기본 정답 모양을 깔아 둡니다 */
export function blankOf(k: RoundKind, form?: AnswerForm): Question {
  const d = kindDef(k);
  let q: Question = {};
  for (const b of d.fixed) q = addBlock(q, b, k);
  return setAnswerForm(q, form ?? d.answers[0]);
}

/** 이 유형의 새 문제를 마지막 문제와 같은 모양으로 — 안내 한 줄처럼 늘 같은 것은 옮겨 적고,
    유형에 없는 블록(예전 역할 나누기 등)은 새 문제에 옮기지 않습니다 */
export function fitToKind(q: Question, k: RoundKind): Question {
  const d = kindDef(k);
  let n = q;
  const form = d.answers.includes(answerForm(n)) ? answerForm(n) : d.answers[0];
  n = setAnswerForm(n, form);
  const ok = allowedBlocks(k, form);
  for (const b of ALL_BLOCKS) if (hasBlock(n, b) && !ok.has(b)) n = dropBlock(n, b);
  for (const b of d.fixed) n = addBlock(n, b, k);
  if (d.glyph) n = { ...n, k: d.glyph };
  return n;
}

/** 유형 바꾸기에서 사라질 내용 — 확인 창에 보여 줍니다 */
export function lostOnChange(qs: Question[], k: RoundKind): { count: number; names: string[] } {
  const names = new Set<string>();
  let count = 0;
  for (const q of qs) {
    const after = fitToKind(q, k);
    const lost = ALL_BLOCKS.filter((b) => {
      if (!hasBlock(q, b) || hasBlock(after, b)) return false;
      return BLOCK_KEYS[b].some((key) => {
        const v = q[key];
        return Array.isArray(v) ? v.some((x) => (Array.isArray(x) ? x.some(Boolean) : !!x)) : !!v;
      });
    });
    if (lost.length) {
      count++;
      lost.forEach((b) => names.add(BLOCK_NAMES[b]));
    }
  }
  return { count, names: [...names] };
}

export const BLOCK_NAMES: Record<KindBlock, string> = {
  tag: '이름표',
  glyph: '큰 글자',
  song: '노래 링크',
  q: '문제 문장',
  s: '안내 한 줄',
  opts: '보기',
  roles: '역할 나누기',
  full: '문제 전문',
  list: '여러 줄 정답',
  a: '정답',
  note: '덧붙임',
};
