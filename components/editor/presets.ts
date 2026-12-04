/* 문제 예시 — 블록을 미리 몇 개 쌓아 둔 출발점입니다.
   라운드는 '문제' 와 '노래' 두 가지뿐이고, 초성 · 이모티콘 같은 것은 블록을 채워 주는 예시입니다.
   예시로 시작한 뒤에도 블록은 마음대로 붙이고 뗄 수 있습니다. */

import { ROUND_COLORS, roundColor } from '@/lib/colors';
import { newItemId } from '@/lib/ids';
import type { AiKind } from '@/lib/ai/kinds';
import { fitToKind, roundKind, type RoundKind } from '@/lib/kinds';
import type { Question, Round } from '@/lib/types';

export type Group = 'glyph' | 'text' | 'song';

export interface Preset {
  id: string;
  /** 큰 글자 / 글 문제 / 노래 — 세 가지로 합쳐 보여 줍니다 */
  group: Group;
  name: string;
  desc: string;
  /** 예시 — 어떻게 쓰는지 한눈에 */
  ex?: string;
  /** 노래면 노래 라운드, 나머지는 모두 자유(문제) 라운드 */
  kind: RoundKind;
  /** AI 로 만들 수 있으면 그 모양 */
  ai?: AiKind;
  make: () => Question;
  /** 이 예시로 라운드를 새로 만들 때 붙일 이름과 하는 방법 */
  round: { t: string; how: string };
}

/** 세부 모양 — AI 로 만들 때와 예전 문제를 읽을 때 씁니다. 화면에 보이는 고르기는 아래 PRESETS(셋) 입니다 */
export const SHAPES: Preset[] = [
  {
    id: 'cho',
    group: 'glyph',
    kind: 'free',
    ai: 'cho',
    name: '초성',
    desc: '초성만 보고 맞히기',
    ex: 'ㅆㄴ → 써니',
    make: () => ({ k: 'cho', g: '', a: '', note: '' }),
    round: { t: '초성 퀴즈', how: '초성만 보고 맞히기. 띄어쓰기도 그대로 보여드립니다' },
  },
  {
    id: 'emoji',
    group: 'glyph',
    kind: 'free',
    ai: 'emoji',
    name: '이모티콘',
    desc: '이모티콘을 보고 맞히기',
    ex: '🥁🎼🩸 → 위플래쉬',
    make: () => ({ k: 'emoji', g: '', a: '', note: '' }),
    round: { t: '이모티콘 퀴즈', how: '이모티콘만 보고 무엇인지 맞히기' },
  },
  {
    id: 'sym',
    group: 'glyph',
    kind: 'free',
    ai: 'sym',
    name: '기호와 글자',
    desc: '기호나 짧은 글자가 무엇인지 맞히기',
    ex: 'lb → 파운드',
    make: () => ({ k: 'sym', g: '', a: '', note: '' }),
    round: { t: '기호 맞추기', how: '화면의 기호가 무엇을 뜻하는지 맞히기' },
  },
  {
    id: 'text',
    group: 'text',
    kind: 'free',
    ai: 'text',
    name: '글 문제',
    desc: '문제를 읽고 답하기',
    ex: '수도가 시드니가 아닌 나라는?',
    make: () => ({ q: '', a: '', note: '' }),
    round: { t: '상식 퀴즈', how: '문제를 듣고 먼저 손 든 팀이 답하기' },
  },
  {
    id: 'choice',
    group: 'text',
    kind: 'free',
    ai: 'choice',
    name: '보기 고르기',
    desc: '보기 중에서 정답 고르기',
    ex: '보기 셋 중 하나',
    make: () => ({ q: '', opts: ['', '', ''], a: '' }),
    round: { t: '골라 보세요', how: '보기 중에서 정답을 고르기' },
  },
  {
    id: 'table',
    group: 'glyph',
    kind: 'free',
    name: '여러 줄 정답',
    desc: '정답을 이름과 설명처럼 여러 줄로 풀어 주기',
    ex: '아이콘 빨리 찾기',
    make: () => ({ k: 'emoji', g: '', s: '', list: [['이름', ''], ['설명', '']] }),
    round: { t: '새 라운드', how: '' },
  },
  {
    id: 'relay',
    group: 'text',
    kind: 'free',
    ai: 'relay',
    name: '이어 듣기',
    desc: '긴 문제를 나눠 읽고, 정답과 함께 원문 공개',
    ex: '문제 이어 듣기',
    make: () => ({
      k: 'emoji',
      g: '🎧',
      s: '진행자가 1번에게만 읽어 줍니다. 감이 오면 "스톱"',
      full: '',
      a: '',
      note: '',
    }),
    round: {
      t: '문제 이어 듣기',
      how: '한 줄로 서서 맨 앞사람만 문제를 듣습니다. 감이 오면 "스톱"을 외치고, 다음 사람에게 그 뒤부터 이어 읽어 줍니다',
    },
  },
  {
    id: 'mission',
    group: 'glyph',
    kind: 'free',
    name: '미션 화면',
    desc: '정답 없이 할 일만 크게 띄우기',
    ex: '절반 무게로 자르기',
    make: () => ({ k: 'emoji', g: '🎯', q: '', s: '' }),
    round: { t: '미션 게임', how: '' },
  },
  {
    id: 'blank',
    group: 'text',
    kind: 'free',
    name: '빈 문제',
    desc: '블록을 직접 골라 쌓기',
    make: () => ({ q: '', a: '' }),
    round: { t: '새 라운드', how: '' },
  },
  {
    id: 'song',
    group: 'song',
    kind: 'song',
    ai: 'song',
    name: '노래',
    desc: '유튜브 링크로 전주를 들려주고 맞히기',
    ex: '전주 듣고 노래 맞추기',
    make: () => ({ yt: '', s: '전주 재생', a: '' }),
    round: {
      t: '전주 듣고 노래 맞추기',
      how: '팀에서 한 명씩 제목, 가수, 한 소절을 나눠 맡습니다. 통과 여부는 진행자가 판단합니다',
    },
  },
];

/** 자유 라운드에서 쓰는 예시 (노래 빼고) */
export const SONG_PRESET = SHAPES.find((p) => p.id === 'song')!;

/** 화면에서 고르는 문제 유형 — 셋으로 합쳤습니다.
    보기, 여러 줄 정답, 문제 전문, 정답 없음(미션)은 유형이 아니라 블록으로 넣고 뺍니다 */
export const PRESETS: Preset[] = [
  {
    id: 'glyph',
    group: 'glyph',
    kind: 'free',
    ai: 'cho',
    name: '큰 글자',
    desc: '초성, 이모티콘, 기호를 화면 가운데 크게 띄우고 맞히기',
    ex: 'ㅆㄴ → 써니',
    make: () => ({ k: 'cho', g: '', a: '', note: '' }),
    round: { t: '새 라운드', how: '' },
  },
  {
    id: 'text',
    group: 'text',
    kind: 'free',
    ai: 'text',
    name: '글 문제',
    desc: '문제를 읽고 답하기. 보기나 여러 줄 정답은 블록으로 더합니다',
    ex: '수도가 시드니가 아닌 나라는?',
    make: () => ({ q: '', a: '', note: '' }),
    round: { t: '새 라운드', how: '' },
  },
  SONG_PRESET,
];
export const FREE_PRESETS = PRESETS.filter((p) => p.kind === 'free');

/** AI 고르기 — 유형 셋 아래 세부 모양 */
export const AI_GROUPS: { group: Group; name: string; shapes: { id: AiKind; name: string }[] }[] = [
  { group: 'glyph', name: '큰 글자', shapes: [{ id: 'cho', name: '초성' }, { id: 'emoji', name: '이모티콘' }, { id: 'sym', name: '기호와 글자' }] },
  { group: 'text', name: '글 문제', shapes: [{ id: 'text', name: '답 쓰기' }, { id: 'choice', name: '보기 고르기' }, { id: 'relay', name: '이어 듣기' }] },
  { group: 'song', name: '노래', shapes: [{ id: 'song', name: '노래' }] },
];
export const shapeById = (id: string) => SHAPES.find((p) => p.id === id);

/** '게임 한 장' — 문제 화면 없이 라운드 표지 한 장으로 하는 게임 */
export const SOLO = {
  name: '게임 한 장',
  desc: '설명과 벌칙이 적힌 라운드 표지 한 장으로 진행합니다. 그 화면에서 이긴 팀을 고릅니다',
  ex: '줄자 cm 맞추기, 양세찬 게임',
};

/** 라운드 색 — KRDS 색 16가지. 아직 안 쓴 색부터 고릅니다 */
const PALETTE = ROUND_COLORS.map((c) => c.hex);

export function nextColor(rounds: Round[]): string {
  // 예전 형광 색으로 저장된 라운드도 화면에서는 KRDS 색으로 보이므로, 그 색을 쓴 것으로 칩니다
  const used = new Set(rounds.map((r) => roundColor(r.c)));
  return PALETTE.find((c) => !used.has(c)) ?? PALETTE[rounds.length % PALETTE.length];
}

/** 라운드 이름표. 점수가 이 이름표에 붙으므로 겹치면 안 됩니다 */
export const newRoundId = () => newItemId().replace(/^q/, 'r');

export const questionFrom = (p: Preset): Question => ({ id: newItemId(), ...p.make() });

/** 새 라운드. preset 이 없으면 '게임 한 장' 입니다 */
export function newRound(rounds: Round[], p: Preset | null): Round {
  return {
    id: newRoundId(),
    t: p ? p.round.t : '새 게임',
    c: nextColor(rounds),
    how: p ? p.round.how : '',
    pen: '',
    ...(p?.kind === 'song' ? { kind: 'song' as const } : {}),
    q: p ? [questionFrom(p)] : [],
  };
}

function graphemes(s: string): number {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    return [...new Intl.Segmenter('ko', { granularity: 'grapheme' }).segment(s)].length;
  }
  return [...s].length;
}

/** 같은 라운드에 문제를 하나 더 넣을 때 — 마지막 문제와 같은 블록을 빈 채로 쌓아 줍니다.
    안내 한 줄 · 역할 · 표의 이름 칸처럼 문제마다 똑같이 쓰는 것은 그대로 옮겨 적습니다 */
export function sameShape(qs: Question[]): Question {
  const last = qs[qs.length - 1];
  const out: Question = { id: newItemId() };
  if (!last) return out;

  if (last.k !== undefined || last.g !== undefined) {
    out.k = last.k ?? 'cho';
    out.g = sharedGlyph(qs);
    if (last.size) out.size = last.size;
  }
  if (last.yt !== undefined) out.yt = '';
  if (last.q !== undefined) out.q = '';
  if (last.s !== undefined) out.s = last.s;
  if (last.opts !== undefined) out.opts = last.opts.map(() => '');
  if (last.roles !== undefined) out.roles = [...last.roles];
  if (last.full !== undefined) out.full = '';
  if (last.list !== undefined) out.list = last.list.map(([k]) => [k, ''] as [string, string]);
  if (last.a !== undefined) out.a = '';
  if (last.note !== undefined) out.note = '';
  return out;
}

/** 문제 모양을 보고 AI 로 만들 때의 모양을 짐작합니다. 못 만드는 모양(여러 줄 정답, 미션)이면 null */
export function aiShapeOf(q: Question | undefined): AiKind | null {
  if (!q) return null;
  if (q.yt !== undefined) return 'song';
  if (q.full !== undefined) return 'relay';
  if (q.list !== undefined) return null;
  if (q.opts !== undefined) return 'choice';
  if (q.a === undefined) return null;
  if (q.k === 'cho' || q.k === 'emoji' || q.k === 'sym') return q.k;
  if (q.q !== undefined) return 'text';
  return null;
}

/** 라운드에 문제 하나 더 — 마지막 문제와 같은 모양. 노래 라운드면 노래 링크 칸이 꼭 있습니다 */
export function nextQuestion(r: Round): Question {
  const qs = r.q || [];
  const k = roundKind(r) ?? 'free';
  const base = qs.length ? sameShape(qs) : { id: newItemId(), ...(k === 'song' ? SONG_PRESET.make() : { q: '', a: '' }) };
  const out = fitToKind(base, k);
  delete out.roles; // 예전 '역할 나누기' 는 새 문제에 옮기지 않습니다
  return { ...out, id: base.id };
}

/** 큰 글자를 옮겨 적을지 — 모든 문제가 같은 글자를 쓰면(🎵 처럼) 옮기고, 문제마다 다르면 비웁니다 */
function sharedGlyph(qs: Question[]): string {
  const gs = qs.map((q) => q.g ?? '');
  const first = gs[0];
  if (!first) return '';
  if (qs.length >= 2) return gs.every((g) => g === first) ? first : '';
  // 문제가 하나뿐이면 알 수 없으니, 🎵 처럼 이모티콘 한 개짜리 표시일 때만 옮깁니다
  return qs[0].k === 'emoji' && graphemes(first) === 1 ? first : '';
}
