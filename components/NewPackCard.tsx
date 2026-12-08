'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';

import { BtnSpin, BusyOverlay } from './ui/BusyOverlay';

/** 홈의 '새 문제집' 카드 — 누르면 빈 문제집(표지만 있고 라운드는 없음)을 만들고 고치는 화면으로 갑니다.
    만드는 동안에는 화면 전체에 안내를 띄웁니다.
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
      window.location.href = '/edit/' + out.id;
    } catch (e) {
      setErr(e instanceof Error ? e.message : '만들지 못했습니다');
      setBusy(false);
    }
  }

  const veil = busy ? <BusyOverlay title="새 문제집을 만드는 중입니다" sub="잠시 뒤 고치는 화면이 열립니다" /> : null;

  if (button) {
    return (
      <>
        <button type="button" className="btn lg on-color with-icon" onClick={start} disabled={busy} aria-busy={busy} title={err || undefined}>
          {busy ? <BtnSpin /> : <Plus size={20} strokeWidth={2.25} aria-hidden="true" />}
          {busy ? '만드는 중…' : err ? '다시 해 보기' : '새 문제집 만들기'}
        </button>
        {veil}
      </>
    );
  }

  return (
    <>
      <button type="button" className="tpl new-pack" onClick={start} disabled={busy} aria-busy={busy}>
        <span className="plus" aria-hidden="true">
          {busy ? <BtnSpin /> : <Plus size={28} strokeWidth={1.75} />}
        </span>
        <b>{busy ? '만드는 중…' : '새 문제집'}</b>
        <span className="desc">{err || '표지에서 시작해 라운드를 하나씩 넣습니다'}</span>
      </button>
      {veil}
    </>
  );
}
