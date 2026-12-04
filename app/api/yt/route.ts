import { NextResponse } from 'next/server';

import { currentUserId } from '@/lib/auth';
import { isVideoId, type YtInfo } from '@/lib/youtube';

/* 노래 링크를 넣으면 고치기 화면이 영상 제목 · 채널을 보여주려고 부릅니다.
   유튜브 oEmbed 는 키가 필요 없고, 브라우저에서 바로 부르면 막혀서(CORS) 서버가 대신 묻습니다.
   다른 사이트에서 재생을 막아 둔 영상이면 oEmbed 가 401 을 돌려주므로, 그걸로 미리 알려줍니다. */

const clip = (v: unknown, n: number) => (typeof v === 'string' ? v.slice(0, n) : '');

export async function GET(req: Request) {
  // 고치는 사람만 씁니다 — 아무나 부르는 중계소가 되지 않게
  if (!(await currentUserId())) return NextResponse.json({ error: '로그인이 필요합니다' }, { status: 401 });

  const id = new URL(req.url).searchParams.get('id');
  if (!isVideoId(id)) return NextResponse.json({ error: '영상 번호가 아닙니다' }, { status: 400 });

  const target = 'https://www.youtube.com/watch?v=' + id;
  let info: YtInfo;
  try {
    const r = await fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent(target), {
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 60 * 60 * 24 },
    });
    if (r.ok) {
      const d = (await r.json()) as Record<string, unknown>;
      info = { ok: true, title: clip(d.title, 200), author: clip(d.author_name, 100) };
    } else if (r.status === 401 || r.status === 403) {
      info = { ok: false, why: 'blocked' };
    } else if (r.status === 400 || r.status === 404) {
      info = { ok: false, why: 'missing' };
    } else {
      info = { ok: false, why: 'unknown' };
    }
  } catch {
    info = { ok: false, why: 'unknown' };
  }
  return NextResponse.json(info, { headers: { 'cache-control': 'private, max-age=3600' } });
}
