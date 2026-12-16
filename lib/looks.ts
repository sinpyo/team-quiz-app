/* 퀴즈 화면 꾸미기 — 바탕, 빛 효과, 무늬, 강조 색, 표지의 단축키 안내.
   문제집마다 pack.look 에 적고, 퀴즈 화면과 고치기 화면의 미리보기가 같은 값을 씁니다.

   바탕은 밝은 것과 어두운 것으로 나뉩니다. 어두운 바탕이면 globals.css 가 #deck 안에서만
   KRDS 뜻 이름(text-basic, surface-white …)을 밝은 쪽 값으로 바꿉니다. 부품 CSS 는 그대로입니다.
   직접 고른 색은 글자가 읽히도록(대비 4.5:1) 밝은 쪽이나 어두운 쪽으로 당겨서 씁니다. */

import type { CSSProperties } from 'react';

import { BRAND, luminance, parseHex, roundColor, toHex } from './colors';
import type { Look, Pack } from './types';

export type Tone = 'light' | 'dark';

export interface Backdrop {
  id: string;
  name: string;
  tone: Tone;
  /** 칸 색을 섞을 때 쓰는 대표 색. 그라데이션이면 글자와 대비가 가장 낮은 쪽 끝 색 */
  base: string;
  /** 그라데이션 바탕이면 그 값 */
  image?: string;
}

/** 미리 만든 바탕 — KRDS 5단계(밝은 쪽)와 90 · 95단계(어두운 쪽) 값 */
export const BACKDROPS: Backdrop[] = [
  { id: 'white', name: '흰색', tone: 'light', base: '#ffffff' },
  { id: 'cloud', name: '구름', tone: 'light', base: '#f4f5f6' },
  { id: 'sky', name: '하늘', tone: 'light', base: '#ecf2fe' },
  { id: 'mint', name: '민트', tone: 'light', base: '#eaf6ec' },
  { id: 'lemon', name: '레몬', tone: 'light', base: '#fff3db' },
  { id: 'peach', name: '복숭아', tone: 'light', base: '#fbeff0' },
  { id: 'dawn', name: '새벽', tone: 'light', base: '#ecf2fe', image: 'linear-gradient(135deg, #ecf2fe 0%, #f3ecfd 52%, #fbeff0 100%)' },
  { id: 'sunset', name: '노을', tone: 'light', base: '#fbeff0', image: 'linear-gradient(135deg, #fff3db 0%, #fbeff0 100%)' },
  // 여러 빛이 겹친 바탕은 맨 아래에 바탕 색을 한 겹 더 깝니다 — 빛 사이 빈 곳이 대표 색으로 비치지 않게
  {
    id: 'pastel',
    name: '파스텔',
    tone: 'light',
    base: '#e2e9ff',
    image:
      'radial-gradient(60% 80% at 0% 0%, #dcf3e4 0%, transparent 70%), radial-gradient(55% 75% at 100% 0%, #e2e9ff 0%, transparent 70%), radial-gradient(70% 75% at 60% 100%, #fbe7f1 0%, transparent 70%), linear-gradient(#f8f9fc, #f8f9fc)',
  },
  { id: 'night', name: '밤하늘', tone: 'dark', base: '#03163a' },
  { id: 'board', name: '칠판', tone: 'dark', base: '#122b18' },
  { id: 'wine', name: '와인', tone: 'dark', base: '#310c0f' },
  { id: 'ink', name: '먹색', tone: 'dark', base: '#131416' },
  { id: 'deep', name: '깊은 바다', tone: 'dark', base: '#03253f', image: 'linear-gradient(135deg, #020f27 0%, #03253f 100%)' },
  { id: 'galaxy', name: '은하수', tone: 'dark', base: '#2a1458', image: 'linear-gradient(135deg, #03163a 0%, #2a1458 100%)' },
  // 처음 만든 퀴즈 화면의 바탕 색(#14101c, #1d1730)
  { id: 'plum', name: '보랏빛 밤', tone: 'dark', base: '#1d1730', image: 'linear-gradient(180deg, #1d1730 0%, #14101c 75%)' },
  {
    id: 'neon',
    name: '네온',
    tone: 'dark',
    base: '#08345e',
    image:
      'radial-gradient(60% 75% at 0% 0%, #3a0d5c 0%, transparent 70%), radial-gradient(55% 75% at 100% 100%, #08345e 0%, transparent 70%), linear-gradient(#0b0b22, #0b0b22)',
  },
];

/** 바탕 무늬. 글자를 가리지 않게 아주 옅게 깝니다 (그림은 globals.css) */
export const PATTERNS: { id: string; name: string }[] = [
  { id: '', name: '없음' },
  { id: 'dots', name: '점' },
  { id: 'grid', name: '모눈' },
  { id: 'confetti', name: '색종이' },
  { id: 'stars', name: '반짝이' },
];

/** 빛 효과 — 장마다 그 장의 색(라운드 색, 고정 장은 강조 색)으로 바탕에 빛을 번지게 합니다.
    처음 만든 퀴즈 화면의 '위에서 번지는 라운드 색 빛'을 옮긴 것이고, 고르지 않으면 '빛 번짐'입니다 (그림은 globals.css) */
export const EFFECTS: { id: string; name: string; desc: string }[] = [
  { id: 'glow', name: '빛 번짐', desc: '위쪽에서 그 장의 색이 은은하게 번집니다' },
  { id: 'aurora', name: '오로라', desc: '그 장의 색과 어울리는 빛 세 가지가 모서리에서 섞입니다' },
  { id: 'spot', name: '무대 조명', desc: '가운데로 조명이 떨어지고 가장자리는 살짝 어두워집니다' },
  { id: 'none', name: '없음', desc: '바탕만 씁니다' },
];

/** 한 번에 꾸미기 — 잘 어울리는 바탕, 빛, 무늬, 색을 묶어 둔 것. 고른 뒤 하나씩 더 바꿔도 됩니다 */
export const THEMES: { id: string; name: string; look: Look }[] = [
  { id: 'basic', name: '기본', look: {} },
  { id: 'first', name: '처음 그 느낌', look: { bg: 'plum', accent: '#d63d4a' } },
  { id: 'party', name: '파티', look: { bg: 'galaxy', fx: 'aurora', pattern: 'confetti' } },
  { id: 'show', name: '퀴즈쇼', look: { bg: 'ink', fx: 'spot', accent: '#9e6a00' } },
  { id: 'spring', name: '봄 소풍', look: { bg: 'pastel', fx: 'aurora', pattern: 'dots', accent: '#228738' } },
  { id: 'chalk', name: '칠판', look: { bg: 'board', pattern: 'grid', accent: '#228738' } },
];

const BACKDROP_IDS = new Set(BACKDROPS.map((b) => b.id));
const PATTERN_IDS = new Set(PATTERNS.map((p) => p.id).filter(Boolean));
const EFFECT_IDS = new Set(EFFECTS.map((e) => e.id));
const HEX6 = /^#[0-9a-f]{6}$/i;

/** 저장해도 되는 꾸미기 값만 남깁니다. 남는 것이 없으면 undefined */
export function cleanLook(v: unknown): Look | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  const out: Look = {};
  if (typeof o.bg === 'string' && (BACKDROP_IDS.has(o.bg) || HEX6.test(o.bg)) && o.bg !== 'white') out.bg = o.bg.toLowerCase();
  if (typeof o.pattern === 'string' && PATTERN_IDS.has(o.pattern)) out.pattern = o.pattern;
  // '빛 번짐'은 기본값이라 적어 두지 않습니다
  if (typeof o.fx === 'string' && EFFECT_IDS.has(o.fx) && o.fx !== 'glow') out.fx = o.fx;
  if (typeof o.accent === 'string' && HEX6.test(o.accent)) out.accent = o.accent.toLowerCase();
  if (o.hideKeys === true) out.hideKeys = true;
  return Object.keys(out).length ? out : undefined;
}

/** 두 꾸밈이 같은지 — 비어 있는 칸은 기본값으로 봅니다. 단축키 안내는 따지지 않습니다 */
const lookKey = (l?: Look) =>
  [l?.bg || 'white', l?.pattern || '', (l?.accent || '').toLowerCase(), l?.fx || 'glow'].join('|');
export const sameLook = (a?: Look, b?: Look) => lookKey(a) === lookKey(b);

type RGB = [number, number, number];

/** 직접 고른 바탕 색 — 글자가 읽히도록 밝은 쪽(휘도 0.72 이상)이나 어두운 쪽(0.04 이하)으로 당깁니다.
    0.72 는 결과표의 흐린 숫자(gray 60)까지 4.5:1 이 되는 값, 0.04 는 밝은 글자가 칸 위에서도 읽히는 값입니다 */
export function fitBackdrop(hex: string): { tone: Tone; base: string } {
  const rgb = parseHex(hex);
  if (!rgb) return { tone: 'light', base: '#ffffff' };
  const L = luminance(rgb);
  const onBlack = (L + 0.05) / 0.05;
  const onWhite = 1.05 / (L + 0.05);
  let cur: RGB = rgb;
  let t = 0;
  if (onBlack >= onWhite) {
    while (luminance(cur) < 0.72 && t < 1) {
      t = Math.min(1, t + 0.02);
      cur = rgb.map((v) => v + (255 - v) * t) as RGB;
    }
    return { tone: 'light', base: toHex(cur) };
  }
  while (luminance(cur) > 0.04 && t < 1) {
    t = Math.min(1, t + 0.02);
    cur = rgb.map((v) => v * (1 - t)) as RGB;
  }
  return { tone: 'dark', base: toHex(cur) };
}

export interface Resolved {
  tone: Tone;
  base: string;
  image?: string;
  pattern?: string;
  /** 빛 효과 */
  fx: string;
  /** 강조 색 (읽히게 고친 값). 고르지 않았으면 없음 */
  accent?: string;
  /** 고른 바탕이 미리 만든 것인지 — 아니면 직접 고른 색 */
  backdrop?: Backdrop;
}

/** 꾸미기 값 → 화면에 그릴 값 */
export function resolveLook(look: Look | undefined): Resolved {
  const bg = look?.bg || 'white';
  const preset = BACKDROPS.find((b) => b.id === bg);
  const fitted = preset ? null : fitBackdrop(bg);
  return {
    tone: preset ? preset.tone : fitted!.tone,
    base: preset ? preset.base : fitted!.base,
    image: preset?.image,
    pattern: look?.pattern || undefined,
    fx: look?.fx || 'glow',
    accent: look?.accent ? roundColor(look.accent) : undefined,
    backdrop: preset,
  };
}

/** 고정 장(표지 · 목차 · 팀 · 결과 · 마지막 장)의 색 */
export const brandOf = (pack: Pack): string => (pack.look?.accent ? roundColor(pack.look.accent) : BRAND);

/** #deck(과 아래 막대 #dock)에 붙이는 속성. 꾸미지 않은 문제집이면 아무것도 붙이지 않습니다.
    빛 효과는 기본('빛 번짐')이면 붙이지 않고, 다른 것을 골랐으면 data-fx 로 붙입니다 */
export function lookProps(pack: Pack): { [k: `data-${string}`]: string | undefined; style?: CSSProperties } {
  const look = pack.look;
  const fx = look?.fx && look.fx !== 'glow' ? look.fx : undefined;
  if (!look || !(look.bg || look.pattern || look.accent)) return fx ? { 'data-fx': fx } : {};
  const r = resolveLook(look);
  const style: Record<string, string> = { '--look-bg': r.base };
  if (r.image) style['--look-img'] = r.image;
  if (r.accent) style['--look-ac'] = r.accent;
  return {
    'data-look': '',
    'data-tone': r.tone,
    'data-pat': r.pattern,
    'data-fx': fx,
    'data-accent': r.accent ? '' : undefined,
    style: style as CSSProperties,
  };
}
