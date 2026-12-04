'use client';

import { Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { IconButton } from '../ui/IconButton';

import { LEVELS, type AiKind, type AiResponse, type Level } from '@/lib/ai/kinds';
import type { Question } from '@/lib/types';

import { AI_GROUPS } from './presets';

/* AI 로 문제 만들기 창.
   - add   : 지금 라운드에 문제를 더합니다. 처음엔 마지막 문제 모양으로 골라 두고, 바꿀 수 있습니다 (노래 라운드는 노래만)
   - round : 모양을 고르면 라운드 이름, 하는 방법, 문제까지 만듭니다 */

const COUNTS = [3, 5, 10] as const;

/** 결과 목록에서 한 줄로 보여주기 */
function line(it: Partial<Question>): { q: string; a: string } {
  if (it.yt !== undefined) return { q: '🎵', a: it.a || '' };
  if (it.g) return { q: it.g, a: it.a || '' };
  if (it.opts) return { q: `${it.q} (${it.opts.join(' / ')})`, a: it.a || '' };
  if (it.full) return { q: it.full, a: it.a || '' };
  return { q: it.q || '', a: it.a || '' };
}

interface Props {
  mode: 'add' | 'round';
  /** 처음 골라 둘 모양 */
  kind?: AiKind;
  /** 고를 수 있는 모양. 하나뿐이면 고르기 칸을 숨깁니다 */
  choices?: AiKind[];
  /** add 일 때 문제를 더할 라운드 */
  round?: { t: string; how?: string };
  /** 문제집에 이미 있는 정답 — 겹치지 않게 보냅니다 */
  avoid: string[];
  onDone: (kind: AiKind, items: Partial<Question>[], round?: { t: string; how: string }) => void;
  onClose: () => void;
}

export function AiDialog({ mode, kind: fixedKind, choices, round, avoid, onDone, onClose }: Props) {
  const groups = AI_GROUPS.map((g) => ({ ...g, shapes: g.shapes.filter((x) => !choices || choices.includes(x.id)) })).filter(
    (g) => g.shapes.length,
  );
  const [kind, setKind] = useState<AiKind>(fixedKind ?? 'text');
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState<number>(5);
  const [level, setLevel] = useState<Level>('normal');
  const [who, setWho] = useState('');
  const [busy, setBusy] = useState(false);
  const [sec, setSec] = useState(0);
  const [err, setErr] = useState('');
  const [res, setRes] = useState<AiResponse | null>(null);
  const [pick, setPick] = useState<boolean[]>([]);
  const topicRef = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    topicRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      abort.current?.abort();
    };
  }, [onClose]);

  useEffect(() => {
    if (!busy) return;
    setSec(0);
    const t = setInterval(() => setSec((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [busy]);

  const make = async () => {
    if (!topic.trim()) {
      setErr('주제를 적어 주세요');
      topicRef.current?.focus();
      return;
    }
    setErr('');
    setBusy(true);
    abort.current = new AbortController();
    try {
      const r = await fetch('/api/ai/questions', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind, topic, count, level, who, round: mode === 'add' ? round : null, avoid }),
        signal: abort.current.signal,
      });
      const j = (await r.json().catch(() => ({}))) as AiResponse & { error?: string };
      if (!r.ok) {
        setErr(j.error || 'AI 가 답하지 못했습니다. 다시 해 주세요');
        return;
      }
      if (!j.items.length) {
        setErr('쓸 만한 문제를 받지 못했습니다. 주제를 조금 바꿔 다시 해 주세요');
        return;
      }
      setRes(j);
      setPick(j.items.map(() => true));
    } catch (e) {
      if ((e as Error).name !== 'AbortError') setErr('연결이 끊겼습니다. 다시 해 주세요');
    } finally {
      setBusy(false);
    }
  };

  const chosen = res ? res.items.filter((_, i) => pick[i]) : [];
  const kindName = AI_GROUPS.flatMap((g) => g.shapes.map((x) => (g.shapes.length > 1 ? `${g.name}(${x.name})` : g.name)).map((n, k) => [g.shapes[k].id, n] as const)).find(([id]) => id === kind)?.[1] ?? '';

  return (
    <div className="modal-bg" onClick={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className="modal md ai" role="dialog" aria-modal="true" aria-labelledby="ai-h">
        <div className="modal-h">
          <div>
            <h2 id="ai-h">{mode === 'round' ? 'AI로 라운드 만들기' : 'AI로 문제 만들기'}</h2>
            <p>
              {mode === 'round'
                ? '문제 유형과 주제를 고르면 라운드 이름, 하는 방법, 문제까지 만듭니다.'
                : `'${round?.t}' 라운드에 ${kindName} 문제를 더합니다.`}
            </p>
          </div>
          <IconButton className="btn sm text" icon={X} size={20} label="닫기" onClick={onClose} />
        </div>

        {res ? (
          <>
            {res.round ? (
              <dl className="ai-round">
                <dt>라운드 이름</dt>
                <dd>
                  <b>{res.round.t}</b>
                </dd>
                <dt>하는 방법</dt>
                <dd>{res.round.how}</dd>
              </dl>
            ) : null}
            <p className="hint ai-top">
              넣을 문제를 고르세요.{res.dropped ? ` 형식이 맞지 않거나 이미 있는 문제 ${res.dropped}개는 뺐습니다.` : ''}
            </p>
            <ul className="ai-list">
              {res.items.map((it, i) => {
                const l = line(it);
                return (
                  <li key={i}>
                    <label>
                      <input
                        type="checkbox"
                        checked={!!pick[i]}
                        onChange={(e) => setPick((p) => p.map((v, k) => (k === i ? e.target.checked : v)))}
                      />
                      <span>
                        <span className="q">{l.q}</span>
                        {l.a ? <b className="a">{l.a}</b> : null}
                        {it.note ? <span className="n">{it.note}</span> : null}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
            <p className="warn">AI가 만든 문제는 틀릴 수 있습니다. 넣기 전에 정답을 한 번 확인해 주세요.</p>
            <div className="modal-foot">
              <button type="button" className="btn text" onClick={() => setRes(null)}>
                주제 바꾸기
              </button>
              <button type="button" className="btn secondary" onClick={() => void make()} disabled={busy}>
                {busy ? `다시 만드는 중… ${sec}초` : '다시 만들기'}
              </button>
              <button
                type="button"
                className="btn primary"
                disabled={!chosen.length || busy}
                onClick={() => onDone(kind, chosen, res.round)}
              >
                {chosen.length}개 넣기
              </button>
            </div>
          </>
        ) : (
          <form
            className="grid"
            onSubmit={(e) => {
              e.preventDefault();
              void make();
            }}
          >
            {(() => {
              const cur = groups.find((g) => g.shapes.some((x) => x.id === kind)) ?? groups[0];
              return (
                <div className="field">
                  <span>문제 유형</span>
                  {groups.length > 1 ? (
                    <div className="chips">
                      {groups.map((g) => (
                        <button
                          key={g.group}
                          type="button"
                          className={'chip' + (cur === g ? ' on' : '')}
                          aria-pressed={cur === g}
                          onClick={() => cur !== g && setKind(g.shapes[0].id)}
                        >
                          {g.name}
                        </button>
                      ))}
                    </div>
                  ) : null}
                  {cur && cur.shapes.length > 1 ? (
                    <div className="seg" role="radiogroup" aria-label={cur.name + ' 모양'}>
                      {cur.shapes.map((x) => (
                        <button
                          key={x.id}
                          type="button"
                          role="radio"
                          aria-checked={kind === x.id}
                          className={kind === x.id ? 'on' : ''}
                          onClick={() => setKind(x.id)}
                        >
                          {x.name}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })()}
            <label className="f">
              <span>주제</span>
              <input
                ref={topicRef}
                type="text"
                value={topic}
                maxLength={80}
                placeholder={kind === 'song' ? '예: 2000년대 발라드, 여름 노래' : '예: 2000년대 한국 영화, 우리 회사 업계 용어'}
                onChange={(e) => setTopic(e.target.value)}
              />
            </label>
            <div className="grid two">
              <div className="field">
                <span>개수</span>
                <div className="seg">
                  {COUNTS.map((n) => (
                    <button key={n} type="button" className={count === n ? 'on' : ''} onClick={() => setCount(n)}>
                      {n}개
                    </button>
                  ))}
                </div>
              </div>
              <div className="field">
                <span>난이도</span>
                <div className="seg">
                  {(Object.keys(LEVELS) as Level[]).map((l) => (
                    <button key={l} type="button" className={level === l ? 'on' : ''} onClick={() => setLevel(l)}>
                      {LEVELS[l]}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <label className="f">
              <span>
                함께하는 사람 <em>없어도 됩니다</em>
              </span>
              <input
                type="text"
                value={who}
                maxLength={60}
                placeholder="예: 30대 회사 동료 20명"
                onChange={(e) => setWho(e.target.value)}
              />
            </label>
            {kind === 'song' ? (
              <p className="hint">AI는 노래 제목과 가수만 정합니다. 유튜브 링크는 문제마다 &lsquo;유튜브에서 찾기&rsquo;로 찾아 붙여 주세요.</p>
            ) : kind === 'cho' ? (
              <p className="hint">AI는 정답만 정하고, 초성은 앱이 직접 계산합니다.</p>
            ) : null}
            {err ? <p className="warn">{err}</p> : null}
            <p className="hint">
              주제와 이 문제집에 이미 있는 정답이 Google Gemini로 전달됩니다. 한 사람이 하루 30번까지 쓸 수 있습니다.
            </p>
            <div className="modal-foot">
              <button type="button" className="btn text" onClick={onClose}>
                취소
              </button>
              <button type="submit" className="btn primary with-icon" disabled={busy}>
                <Sparkles size={18} strokeWidth={1.75} aria-hidden="true" />
                {busy ? `만드는 중… ${sec}초` : '만들기'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
