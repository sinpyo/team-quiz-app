'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/** 문제집을 만들거나 복사하는 동안 화면 전체를 덮는 안내.
    다음 화면이 열릴 때까지 떠 있어서, 눌렀는데 아무 일도 없는 것처럼 보이지 않게 합니다 (base.css 의 .busy-veil) */
export function BusyOverlay({ title, sub }: { title: string; sub?: string }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  useEffect(() => setHost(document.body), []);
  if (!host) return null;
  return createPortal(
    <div className="busy-veil" role="alert" aria-busy="true">
      <div className="busy-card">
        <span className="busy-spin" aria-hidden="true">
          🎲
        </span>
        <b>{title}</b>
        {sub ? <small>{sub}</small> : null}
      </div>
    </div>,
    host,
  );
}

/** 단추 안에 붙이는 작은 도는 표시 */
export function BtnSpin() {
  return <span className="btn-spin" aria-hidden="true" />;
}
