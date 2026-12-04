import { and, count, eq, gt } from 'drizzle-orm';
import { NextResponse } from 'next/server';

import { AiBusy, aiReady, askGemini } from '@/lib/ai/gemini';
import type { AiRequest } from '@/lib/ai/prompt';
import { answerKey, isAiKind, LEVELS, toQuestion, type AiResponse, type Level } from '@/lib/ai/shape';
import { currentUserId } from '@/lib/auth';
import { db, schema } from '@/lib/db';
import type { Question } from '@/lib/types';

/* AI 로 문제 만들기.
   - 로그인한 사람만, 한 사람에 하루(최근 24시간) 30번까지
   - 주제 · 문제 내용은 저장하지 않고, 누가 언제 몇 개를 만들었는지만 남깁니다
   - Gemini 가 준 문제는 유형별로 검사해서, 쓸 수 없는 것은 빼고 몇 개 뺐는지 알려줍니다 */

export const maxDuration = 60;

const DAILY_LIMIT = 30;
const COUNTS = [3, 5, 10];

const str = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : '');

type Body = {
  kind?: unknown;
  topic?: unknown;
  count?: unknown;
  level?: unknown;
  who?: unknown;
  round?: { t?: unknown; how?: unknown } | null;
  avoid?: unknown;
};

export async function POST(req: Request) {
  const me = await currentUserId();
  if (!me) return NextResponse.json({ error: '로그인이 필요합니다' }, { status: 401 });
  if (!aiReady()) return NextResponse.json({ error: 'AI 키가 아직 설정되지 않았습니다' }, { status: 503 });

  let b: Body;
  try {
    b = (await req.json()) as Body;
  } catch {
    return NextResponse.json({ error: '요청을 읽지 못했습니다' }, { status: 400 });
  }
  const topic = str(b.topic, 80);
  if (!isAiKind(b.kind)) return NextResponse.json({ error: 'AI 로 만들 수 없는 유형입니다' }, { status: 400 });
  if (!topic) return NextResponse.json({ error: '주제를 적어 주세요' }, { status: 400 });

  const r: AiRequest = {
    kind: b.kind,
    topic,
    count: COUNTS.includes(Number(b.count)) ? Number(b.count) : 5,
    level: (b.level as string) in LEVELS ? (b.level as Level) : 'normal',
    who: str(b.who, 60) || undefined,
    round: b.round && str(b.round.t, 40) ? { t: str(b.round.t, 40), how: str(b.round.how, 200) } : undefined,
    avoid: Array.isArray(b.avoid) ? b.avoid.map((x) => str(x, 40)).filter(Boolean).slice(0, 200) : [],
  };

  // 하루 한도
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const [{ n }] = await db()
    .select({ n: count() })
    .from(schema.aiRuns)
    .where(and(eq(schema.aiRuns.userId, me), gt(schema.aiRuns.createdAt, since)));
  if (n >= DAILY_LIMIT) {
    return NextResponse.json(
      { error: `AI 로 만들기는 하루 ${DAILY_LIMIT}번까지입니다. 내일 다시 써 주세요` },
      { status: 429 },
    );
  }

  let raw: unknown;
  try {
    raw = await askGemini(r);
  } catch (e) {
    if (e instanceof AiBusy) {
      return NextResponse.json({ error: 'AI 가 지금 붐빕니다. 1분쯤 뒤에 다시 해 주세요' }, { status: 429 });
    }
    console.error('ai/questions', e);
    return NextResponse.json({ error: 'AI 가 답하지 못했습니다. 다시 해 주세요' }, { status: 502 });
  }

  const out = (raw ?? {}) as { items?: unknown; round?: { t?: unknown; how?: unknown } };
  const list = Array.isArray(out.items) ? out.items.slice(0, r.count + 2) : [];
  const seen = new Set(r.avoid.map((a) => answerKey({ a })));
  const items: Partial<Question>[] = [];
  for (const x of list) {
    const q = toQuestion(r.kind, x);
    if (!q) continue;
    const key = answerKey(q);
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(q);
    if (items.length >= r.count) break;
  }
  const dropped = Math.max(0, Math.min(list.length, r.count) - items.length);

  await db().insert(schema.aiRuns).values({ userId: me, kind: r.kind, made: items.length });

  const res: AiResponse = { items, dropped, left: Math.max(0, DAILY_LIMIT - n - 1) };
  if (!r.round) {
    const t = str(out.round?.t, 24);
    if (t) res.round = { t, how: str(out.round?.how, 200) };
  }
  return NextResponse.json(res);
}
