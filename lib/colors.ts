/* 라운드 색.
   화면이 밝아지면서 라운드 색도 KRDS 색에서 고릅니다. 흰 바탕 위에서 글자로 써도 읽히는(대비 4.5:1 이상)
   KRDS 50 · 60 단계만 씁니다.

   예전 문제집(어두운 화면 시절)에 저장된 형광 색은 지우거나 고치지 않고,
   그릴 때만 짝지은 KRDS 색으로 바꿔 보여 줍니다. 사용자가 직접 고른 색은 그대로 쓰되,
   흰 바탕에서 안 읽힐 만큼 밝으면 읽힐 때까지 어둡게 해서 씁니다. */

export interface RoundColor {
  hex: string;
  /** KRDS 이름 — 고르는 칸에 마우스를 올리면 뜹니다 */
  name: string;
}

/** 새 라운드에 차례로 붙는 색. 옆 라운드와 겹치지 않게 색 계열을 번갈아 둡니다 */
export const ROUND_COLORS: RoundColor[] = [
  { hex: '#256ef4', name: 'primary 50' },
  { hex: '#d63d4a', name: 'point 50' },
  { hex: '#228738', name: 'success 50' },
  { hex: '#9e6a00', name: 'warning 50' },
  { hex: '#346fb2', name: 'secondary 50' },
  { hex: '#de3412', name: 'danger 50' },
  { hex: '#0b78cb', name: 'information 50' },
  { hex: '#61758f', name: 'graphic 50' },
  { hex: '#0b50d0', name: 'primary 60' },
  { hex: '#ab2b36', name: 'point 60' },
  { hex: '#267337', name: 'success 60' },
  { hex: '#8a5c00', name: 'warning 60' },
  { hex: '#1c589c', name: 'secondary 60' },
  { hex: '#bd2c0f', name: 'danger 60' },
  { hex: '#096ab3', name: 'information 60' },
  { hex: '#39506c', name: 'graphic 70' },
];

/** 고정 장(표지 · 목차 · 팀 · 결과 · 예고)의 색 — KRDS primary 50 */
export const BRAND = '#256ef4';
/** 색이 없을 때 — KRDS graphic 50 */
export const NEUTRAL = '#61758f';

/** 예전 형광 색 16개 → 같은 자리의 KRDS 색. 기본 문제집이 이 순서로 색을 썼습니다 */
const LEGACY = [
  '#ff5f8d', '#35e0d0', '#ffc93c', '#b388ff', '#ff8a3d', '#6ee787', '#4dabf7', '#ff6bd6',
  '#d4e157', '#5ce1e6', '#ffa8a8', '#c0a3ff', '#ffd166', '#8ce99a', '#ff9f43', '#ff4d4d',
];
const LEGACY_MAP = new Map<string, string>(LEGACY.map((c, i) => [c, ROUND_COLORS[i].hex]));
/* 예전 고정 장 · 기본값 색 */
LEGACY_MAP.set('#ff4d5e', BRAND);
LEGACY_MAP.set('#4d8cff', BRAND);
LEGACY_MAP.set('#ffd93d', BRAND);
LEGACY_MAP.set('#a78bfa', BRAND);
LEGACY_MAP.set('#9a8db6', NEUTRAL);

function parse(hex: string): [number, number, number] | null {
  const m = /^#([0-9a-f]{3,8})$/i.exec(hex.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3 || h.length === 4) h = h.slice(0, 3).split('').map((c) => c + c).join('');
  if (h.length !== 6 && h.length !== 8) return null;
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

const toHex = (rgb: [number, number, number]) =>
  '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');

/** WCAG 상대 휘도 */
function luminance([r, g, b]: [number, number, number]): number {
  const f = (c: number) => {
    const s = c / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

/** 흰 바탕과의 대비 */
export function contrastOnWhite(hex: string): number {
  const rgb = parse(hex);
  if (!rgb) return 1;
  return 1.05 / (luminance(rgb) + 0.05);
}

const cache = new Map<string, string>();

/* 꾸미기(lib/looks.ts)에서도 같은 계산을 씁니다 */
export { parse as parseHex, toHex, luminance };

/** 화면에 그릴 라운드 색. 예전 형광 색은 KRDS 색으로, 너무 밝은 색은 읽힐 만큼 어둡게 */
export function roundColor(c: string | undefined | null): string {
  const key = (c || '').trim().toLowerCase();
  if (!key) return NEUTRAL;
  const hit = cache.get(key);
  if (hit) return hit;

  let out = LEGACY_MAP.get(key);
  if (!out) {
    const rgb = parse(key);
    if (!rgb) {
      out = NEUTRAL;
    } else {
      // 검정을 조금씩 섞어 흰 바탕 대비 4.5:1 이 될 때까지 어둡게 합니다
      let t = 0;
      let cur = rgb;
      while (1.05 / (luminance(cur) + 0.05) < 4.5 && t < 1) {
        t += 0.04;
        cur = [rgb[0] * (1 - t), rgb[1] * (1 - t), rgb[2] * (1 - t)];
      }
      out = toHex(cur);
    }
  }
  cache.set(key, out);
  return out;
}

/** 라운드 색 고르는 칸에서 지금 고른 색 — 예전 형광 색이면 짝지은 KRDS 색을 고른 것으로 봅니다 */
export function pickedColor(c: string | undefined | null): string {
  return roundColor(c);
}
