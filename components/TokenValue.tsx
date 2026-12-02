'use client';

import { useEffect, useState } from 'react';

/** CSS 변수의 실제 값을 화면에 적습니다 — 이 페이지에 보이는 숫자가 곧 지금 쓰는 값입니다 */
export function TokenValue({ name, as = 'raw' }: { name: string; as?: 'raw' | 'px' }) {
  const [v, setV] = useState('');
  useEffect(() => {
    const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    if (as === 'px' && raw.endsWith('rem')) {
      const px = parseFloat(raw) * parseFloat(getComputedStyle(document.documentElement).fontSize);
      setV(`${Math.round(px * 100) / 100}px`);
    } else {
      setV(raw);
    }
  }, [name, as]);
  return <code>{v || '…'}</code>;
}
