/* 퀴즈 화면 꾸미기 — 바탕, 무늬, 강조 색, 표지의 단축키 안내.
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
  { id: 'night', name: '밤하늘', tone: 'dark', base: '#03163a' },
  { id: 'board', name: '칠판', tone: 'dark', base: '#122b18' },
  { id: 'wine', name: '와인', tone: 'dark', base: '#310c0f' },
  { id: 'ink', name: '먹색', tone: 'dark', base: '#131416' },
  { id: 'deep', name: '깊은 바다', tone: 'dark', base: '#03253f', image: 'linear-gradient(135deg, #020f27 0%, #03253f 100%)' },
  { id: 'galaxy', name: '은하수', tone: 'dark', base: '#2a1458', image: 'linear-gradient(135deg, #03163a 0%, #2a1458 100%)' },
];

/** 바탕 무늬. 글자를 가리지 않게 아주 옅게 깝니다 (그림은 globals.css) */
export const PATTERNS: { id: string; name: string }[] = [
  { id: '', name: '없음' },
  { id: 'dots', name: '점' },
  { id: 'grid', name: '모눈' },
  { id: 'confetti', name: '색종이' },
  { id: 'stars', name: '반짝이' },
];

const BACKDROP_IDS = new Set(BACKDROPS.map((b) => b.id));
const PATTERN_IDS = new Set(PATTERNS.map((p) => p.id).filter(Boolean));
const HEX6 = /^#[0-9a-f]{6}$/i;

/** 저장해도 되는 꾸미기 값만 남깁니다. 남는 것이 없으면 undefined */
export function cleanLook(v: unknown): Look | undefined {
  if (!v || typeof v !== 'object') return undefined;
  const o = v as Record<string, unknown>;
  const out: Look = {};
  if (typeof o.bg === 'string' && (BACKDROP_IDS.has(o.bg) || HEX6.test(o.bg)) && o.bg !== 'white') out.bg = o.bg.toLowerCase();
  if (typeof o.pattern === 'string' && PATTERN_IDS.has(o.pattern)) out.pattern = o.pattern;
  if (typeof o.accent === 'string' && HEX6.test(o.accent)) out.accent = o.accent.toLowerCase();
  if (o.hideKeys === true) out.hideKeys = true;
  return Object.keys(out).length ? out : undefined;
}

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
    accent: look?.accent ? roundColor(look.accent) : undefined,
    backdrop: preset,
  };
}

/** 고정 장(표지 · 목차 · 팀 · 결과 · 마지막 장)의 색 */
export const brandOf = (pack: Pack): string => (pack.look?.accent ? roundColor(pack.look.accent) : BRAND);

/** #deck(과 아래 막대 #dock)에 붙이는 속성. 꾸미지 않은 문제집이면 아무것도 붙이지 않습니다 */
export function lookProps(pack: Pack): { [k: `data-${string}`]: string | undefined; style?: CSSProperties } {
  const look = pack.look;
  if (!look || !(look.bg || look.pattern || look.accent)) return {};
  const r = resolveLook(look);
  const style: Record<string, string> = { '--look-bg': r.base };
  if (r.image) style['--look-img'] = r.image;
  if (r.accent) style['--look-ac'] = r.accent;
  return {
    'data-look': '',
    'data-tone': r.tone,
    'data-pat': r.pattern,
    'data-accent': r.accent ? '' : undefined,
    style: style as CSSProperties,
  };
}
