'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { ROUND_COLORS } from '@/lib/colors';
import { vars } from '@/lib/css';
import type { LibraryRow } from '@/lib/library';
import { MoreMenu } from './MoreMenu';
import { saveAsTemplate } from './saveAsTemplate';

const when = (iso: string) => {
  const d = new Date(iso);
  const min = Math.floor((Date.now() - d.getTime()) / 60000);
  if (min < 1) return '방금';
  if (min < 60) return `${min}분 전`;
  if (min < 60 * 24) return `${Math.floor(min / 60)}시간 전`;
  if (min < 60 * 24 * 7) return `${Math.floor(min / 1440)}일 전`;
  return `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.에`;
};

/** 내 문제집 목록. 줄을 누르면 고치는 화면으로 갑니다. 한 줄에는 [진행] 만 두고, 나머지는 '더 보기' 안에 둡니다 */
export function PackList({ packs }: { packs: LibraryRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  async function remove(p: LibraryRow) {
    if (!window.confirm(`"${p.title}" 을(를) 지울까요? 되돌릴 수 없습니다.`)) return;
    setBusy(p.id);
    setErr('');
    setMsg('');
    const res = await fetch('/api/packs/' + p.id, { method: 'DELETE' });
    if (!res.ok) {
      const out = (await res.json()) as { error?: string };
      setErr(out.error || '지우지 못했습니다');
    }
    setBusy(null);
    router.refresh();
  }

  async function toTemplate(p: LibraryRow) {
    setErr('');
    setMsg('');
    setBusy(p.id);
    const out = await saveAsTemplate(p.id, p.title);
    setBusy(null);
    if (out.error) setErr(out.error);
    if (out.id) {
      setMsg('템플릿으로 저장했습니다. 위의 템플릿 목록에 들어 있습니다.');
      router.refresh();
    }
  }

  return (
    <>
      <div className="msgs" role="status">
        {err ? <p className="warn">{err}</p> : null}
        {msg ? <p className="ok">{msg}</p> : null}
      </div>

      {packs.length === 0 ? (
        <div className="empty">
          아직 만든 문제집이 없습니다.
          <br />
          위에서 <b>템플릿</b>을 하나 골라 시작하세요.
        </div>
      ) : (
        <ul className="packs">
          {packs.map((p, i) => (
            <li className="pack" key={p.id} style={vars({ '--tc': ROUND_COLORS[(i * 3 + 1) % ROUND_COLORS.length].hex })}>
              <span className="pface" aria-hidden="true">
                {p.face || '📋'}
              </span>
              <div className="name">
                {/* 이 링크가 줄 전체를 덮습니다 (ui.css 의 .pack .open::after) */}
                <a className="open" href={'/edit/' + p.id}>
                  <b>{p.title}</b>
                  {p.mine ? null : <span className="badge">초대받음</span>}
                </a>
                <span className="meta">
                  <span className="badge">{p.rounds ? `${p.rounds}라운드` : '라운드 없음'}</span>
                  <span className="badge">문제 {p.questions}개</span>
                  <span>{when(p.updatedAt)} 고침</span>
                </span>
              </div>
              <div className="row">
                <a className="btn sm primary" href={'/play/' + p.viewToken}>
                  진행
                </a>
                <MoreMenu>
                  {p.mine ? <a href={'/share/' + p.id}>공유</a> : null}
                  <button type="button" onClick={() => toTemplate(p)} disabled={busy === p.id}>
                    템플릿으로 저장
                  </button>
                  {p.mine ? (
                    <>
                      <hr />
                      <button type="button" className="danger" onClick={() => remove(p)} disabled={busy === p.id}>
                        지우기
                      </button>
                    </>
                  ) : null}
                </MoreMenu>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
