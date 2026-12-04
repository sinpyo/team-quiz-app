/* 유튜브 주소 알아보기.
   문제 고치기 화면 · 퀴즈 화면 · 서버가 모두 이 파일 하나를 씁니다.

   알아보는 주소 모양:
     https://www.youtube.com/watch?v=ID&t=1m05s      (m. · music. 도)
     https://youtu.be/ID?t=65
     https://www.youtube.com/shorts/ID · /embed/ID · /live/ID
     https://www.youtube-nocookie.com/embed/ID?start=65
     ID (11자만)
   시작 위치는 t= · start= 를 읽습니다 (65 · 65s · 1m5s · 1h2m3s · 1:05). */

export interface YtRef {
  /** 영상 번호 11자 */
  id: string;
  /** 시작 위치(초). 처음부터면 없음 */
  start?: number;
}

/** /api/yt 가 돌려주는 영상 정보. blocked = 다른 사이트에서 재생을 막아 둠, missing = 없거나 비공개 */
export type YtInfo =
  | { ok: true; title: string; author: string }
  | { ok: false; why: 'blocked' | 'missing' | 'unknown' };

/** 시작 위치는 10시간까지만 받습니다 */
export const MAX_START = 36000;

const ID = /^[\w-]{11}$/;
const HOSTS = new Set(['youtube.com', 'youtube-nocookie.com', 'youtu.be']);

export const isVideoId = (v: unknown): v is string => typeof v === 'string' && ID.test(v);

/** '65' · '65s' · '1m5s' · '1h2m3s' · '1:05' · '1:02:03' → 초. 못 알아보면 null */
export function parseStart(v: string): number | null {
  const t = String(v ?? '').trim().toLowerCase();
  if (!t) return 0;
  let s: number | null = null;
  if (/^\d+(\.\d+)?s?$/.test(t)) s = Math.floor(parseFloat(t));
  else {
    const hms = t.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
    if (hms && (hms[1] || hms[2] || hms[3])) s = +(hms[1] || 0) * 3600 + +(hms[2] || 0) * 60 + +(hms[3] || 0);
    else {
      const c = t.match(/^(?:(\d+):)?(\d{1,2}):(\d{2})$/);
      if (c) s = +(c[1] || 0) * 3600 + +c[2] * 60 + +c[3];
    }
  }
  if (s === null || !Number.isFinite(s)) return null;
  return Math.min(Math.max(0, s), MAX_START);
}

/** 어떤 모양의 유튜브 주소든 영상 번호와 시작 위치를 뽑습니다. 못 알아보면 null */
export function parseYouTube(raw: string): YtRef | null {
  const t = String(raw ?? '').trim();
  if (!t) return null;
  if (ID.test(t)) return { id: t };

  let u: URL;
  try {
    u = new URL(/^https?:\/\//i.test(t) ? t : 'https://' + t);
  } catch {
    return null;
  }
  const host = u.hostname.toLowerCase().replace(/^(www|m|music)\./, '');
  if (!HOSTS.has(host)) return null;

  let id: string | null = null;
  if (host === 'youtu.be') id = u.pathname.split('/')[1] || null;
  else if (u.pathname === '/watch') id = u.searchParams.get('v');
  else id = u.pathname.match(/^\/(?:embed|shorts|live|v|e)\/([\w-]{11})(?:[/?#]|$)/)?.[1] ?? null;
  if (!id || !ID.test(id)) return null;

  const rawStart = u.searchParams.get('t') ?? u.searchParams.get('start') ?? u.hash.match(/[#&]t=([^&]+)/)?.[1] ?? '';
  const start = parseStart(rawStart);
  return start ? { id, start } : { id };
}

/** 초 → '1:05' (한 시간이 넘으면 '1:02:03') */
export function clock(sec: number | undefined): string {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}

/** 고치기 화면의 링크 칸에 보여줄 주소 */
export const shortUrl = (id: string) => `https://youtu.be/${id}`;

/** 유튜브에서 여는 주소 — 시작 위치가 있으면 거기서부터 */
export const watchUrl = (id: string, start?: number) =>
  `https://www.youtube.com/watch?v=${encodeURIComponent(id)}${start ? `&t=${start}s` : ''}`;

/** 정답을 열면 앨범 사진처럼 뜨는 영상 표지 */
export const thumbUrl = (id: string) => `https://img.youtube.com/vi/${id}/hqdefault.jpg`;

/** 고치기 화면의 '들어 보기' 재생기 — 쿠키를 남기지 않는 주소를 씁니다 */
export const embedUrl = (id: string, start?: number) =>
  `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1${start ? `&start=${start}` : ''}`;

/** 링크가 없을 때 정답 글자로 유튜브를 찾아보는 주소 */
export const searchUrl = (q: string) => 'https://www.youtube.com/results?search_query=' + encodeURIComponent(q.trim());
