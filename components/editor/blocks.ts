/* 문제 하나를 이루는 블록들.

   문제는 블록을 쌓아서 만듭니다. 블록마다 문제 데이터의 칸 몇 개를 맡고,
   그 칸이 있으면(빈 글자라도) 블록이 있는 것입니다. 그래서 따로 '종류' 를 적어 두지 않아도
   예전 문제집을 그대로 열 수 있고, 퀴즈 화면도 지금 그대로 그립니다.

   순서는 퀴즈 화면에 그려지는 순서와 같습니다 (bodies.tsx 의 QuestionBody, Answer.tsx). */

import {
  CircleCheck,
  Info,
  ListChecks,
  Music,
  Rows3,
  ScrollText,
  StickyNote,
  Tag,
  Type,
  Users,
  type LucideIcon,
} from 'lucide-react';

import type { Question } from '@/lib/types';

export type BlockId = 'tag' | 'main' | 'song' | 's' | 'opts' | 'roles' | 'full' | 'list' | 'a' | 'note';

/** show 는 문제 화면에 바로 보이는 것, answer 는 → 를 한 번 더 눌러야 열리는 정답 상자 */
export type Zone = 'show' | 'answer';

export interface BlockDef {
  id: BlockId;
  zone: Zone;
  name: string;
  /** 블록 머리와 '블록 추가' 메뉴의 아이콘 */
  icon: LucideIcon;
  /** '블록 추가' 메뉴에 이름과 같이 보이는 설명 */
  hint: string;
  has: (it: Question) => boolean;
  add: (it: Question) => Question;
  remove: (it: Question) => Question;
}

const without = (it: Question, ...keys: (keyof Question)[]): Question => {
  const next = { ...it };
  for (const k of keys) delete next[k];
  return next;
};

/** 글자 하나만 맡는 블록 */
const textBlock = (
  id: 'tag' | 's' | 'full' | 'a' | 'note',
  zone: Zone,
  name: string,
  icon: LucideIcon,
  hint: string,
): BlockDef => ({
  id,
  zone,
  name,
  icon,
  hint,
  has: (it) => it[id] !== undefined,
  add: (it) => ({ ...it, [id]: '' }),
  remove: (it) => without(it, id),
});

export const BLOCKS: BlockDef[] = [
  textBlock('tag', 'show', '번호 대신 이름표', Tag, "문제 번호 자리에 '보너스'처럼 다른 이름을 띄웁니다"),
  {
    id: 'song',
    zone: 'show',
    name: '노래 (유튜브)',
    icon: Music,
    hint: '유튜브 링크로 노래를 들려줍니다. 화면에는 🎵 가 뜨고, 정답을 열면 앨범 사진이 뜹니다',
    has: (it) => it.yt !== undefined,
    add: (it) => ({ ...it, yt: '' }),
    remove: (it) => without(it, 'yt', 'ys', 'art', 'artText'),
  },
  {
    id: 'main',
    zone: 'show',
    name: '문제',
    icon: Type,
    hint: '화면 가운데 크게 띄우는 문제. 글, 초성, 이모티콘, 기호 중에서 고릅니다',
    has: (it) => it.k !== undefined || it.g !== undefined || it.q !== undefined,
    add: (it) => ({ ...it, q: it.q ?? '' }),
    remove: (it) => without(it, 'k', 'g', 'size', 'q'),
  },
  textBlock('s', 'show', '안내 한 줄', Info, '화면 아래에 작은 글씨로 하는 방법을 알려 줍니다'),
  {
    id: 'opts',
    zone: 'show',
    name: '보기',
    icon: ListChecks,
    hint: '고를 수 있는 보기를 나란히 띄웁니다. 정답은 보기 중에서 고릅니다',
    has: (it) => it.opts !== undefined,
    add: (it) => ({ ...it, opts: ['', ''], a: it.a ?? '' }),
    remove: (it) => without(it, 'opts'),
  },
  {
    id: 'roles',
    zone: 'show',
    name: '역할 나누기',
    icon: Users,
    hint: '제목, 가수, 한 소절처럼 팀원마다 맡을 것을 띄웁니다',
    has: (it) => it.roles !== undefined,
    add: (it) => ({ ...it, roles: ['', ''] }),
    remove: (it) => without(it, 'roles'),
  },
  textBlock('full', 'answer', '문제 전문', ScrollText, '이어 듣기처럼 원래 문제 전체를 정답과 같이 보여줍니다'),
  {
    id: 'list',
    zone: 'answer',
    name: '여러 줄 정답',
    icon: Rows3,
    hint: '이름과 설명처럼 정답을 여러 줄로 풀어 보여줍니다',
    has: (it) => it.list !== undefined,
    add: (it) => ({ ...it, list: [['', '']] }),
    remove: (it) => without(it, 'list'),
  },
  textBlock('a', 'answer', '정답', CircleCheck, '정답을 크게 보여줍니다'),
  textBlock('note', 'answer', '정답 덧붙임', StickyNote, '정답 아래 작은 글씨로 풀이를 붙입니다'),
];

export const blockById = (id: BlockId) => BLOCKS.find((b) => b.id === id)!;

/** 접힌 문제 카드 머리의 제목 한 줄 — main 은 문제 글, sub 는 옆에 옅게 붙여 구별하는 글(정답이면 isAnswer) */
export interface QTitle {
  main: string;
  sub?: string;
  isAnswer?: boolean;
}

const oneLine = (x?: string) => (x ?? '').replace(/\s+/g, ' ').trim();

/** 라운드 문제들의 제목 — 문제를 펼치지 않아도 어느 문제인지 알아보게 합니다.
    문제 글(큰 글자 + 문장)을 쓰고, 노래(🎵) · 문제 이어 듣기(🎧)처럼 문제마다 같은 글자만 있으면
    정답을 옅게 붙여 구별합니다. 정답도 없으면(그림 이어그리기 ✏️) 안내 한 줄을 붙입니다 */
export function titlesOf(qs: Question[]): QTitle[] {
  const mainOf = (it: Question) => {
    const m = [oneLine(it.g), oneLine(it.q)].filter(Boolean).join(' ');
    return m || (it.yt !== undefined ? '🎵' : oneLine(it.s));
  };
  const mains = qs.map(mainOf);
  const seen = new Map<string, number>();
  for (const m of mains) if (m) seen.set(m, (seen.get(m) ?? 0) + 1);
  return qs.map((it, i) => {
    const main = mains[i];
    if (main && (seen.get(main) ?? 0) < 2) return { main };
    const answer = oneLine(it.a) || (it.list ?? []).map(([k]) => oneLine(k)).filter(Boolean).join(', ');
    if (answer) return { main, sub: answer, isAnswer: true };
    const s = oneLine(it.s);
    return s && s !== main ? { main, sub: s } : { main };
  });
}

/** 이 문제를 목록에서 한 줄로 보여줄 때 */
export function peekOf(it: Question): string {
  // 노래는 문제마다 같은 안내(전주 재생)보다 🎵 가 알아보기 쉽습니다
  if (it.yt !== undefined) return it.q || it.g || '🎵';
  if (it.g) return it.q ? `${it.g} ${it.q}` : it.g;
  return it.q || it.s || it.a || '';
}
