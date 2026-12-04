'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';

/** 홈의 '새 문제집' 카드 — 누르면 빈 문제집을 만들고 바로 첫 문제를 고치는 화면으로 갑니다.
    button 이면 배너 안의 흰 단추로 그립니다 */
export function NewPackCard({ button }: { button?: boolean } = {}) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  async function start() {
    if (busy) return;
    setBusy(true);
    setErr('');
    try {
      const res = await fetch('/api/packs', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ from: { template: 'blank' } }),
      });
      if (res.status === 401) {
        window.location.href = '/api/auth/google?next=' + encodeURIComponent('/templates/blank?start=1');
        return;
      }
      const out = (await res.json()) as { id?: string; error?: string };
      if (!res.ok || !out.id) throw new Error(out.error || '만들지 못했습니다');
      window.location.href = '/edit/' + out.id + '?start=1';
    } catch (e) {
      setErr(e instanceof Error ? e.message : '만들지 못했습니다');
      setBusy(false);
    }
  }

  if (button) {
    return (
      <button type="button" className="btn lg on-color with-icon" onClick={start} disabled={busy} aria-busy={busy} title={err || undefined}>
        <Plus size={20} strokeWidth={2.25} aria-hidden="true" />
        {busy ? '만드는 중…' : err ? '다시 해 보기' : '새 문제집 만들기'}
      </button>
    );
  }

  return (
    <button type="button" className="tpl new-pack" onClick={start} disabled={busy} aria-busy={busy}>
      <span className="plus" aria-hidden="true">
        <Plus size={28} strokeWidth={1.75} />
      </span>
      <b>{busy ? '만드는 중…' : '새 문제집'}</b>
      <span className="desc">{err || '빈 문제 하나에서 바로 시작합니다'}</span>
    </button>
  );
}
