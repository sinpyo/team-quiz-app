'use client';

import { Ellipsis } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface Props {
  label?: string;
  /** 단추 크기 — KRDS xsmall(32px) / small(40px) */
  size?: 'xs' | 'sm';
  /** 테두리 없는 글자 단추로 (고치기 화면 맨 위 막대처럼 아이콘 단추가 나란히 있을 때) */
  quiet?: boolean;
  children: React.ReactNode;
}

/** '더 보기' 메뉴. 자주 안 쓰는 일을 한 단추 뒤에 모아 둡니다.
    메뉴 밖을 누르거나 Esc 를 누르면 닫히고, 항목을 누르면 그 일을 하고 닫힙니다 */
export function MoreMenu({ label = '더 보기', size = 'sm', quiet = false, children }: Props) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      const el = ref.current;
      if (el?.open && !el.contains(e.target as Node)) el.open = false;
    };
    const onKey = (e: KeyboardEvent) => {
      const el = ref.current;
      if (e.key !== 'Escape' || !el?.open) return;
      el.open = false;
      el.querySelector('summary')?.focus();
    };
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  return (
    <details className="more" ref={ref}>
      <summary className={'btn icon ' + size + (quiet ? ' text' : '')} aria-label={label} data-tip={label}>
        <Ellipsis size={18} strokeWidth={1.75} aria-hidden="true" />
      </summary>
      <div
        className="more-pop"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('a, button') && ref.current) ref.current.open = false;
        }}
      >
        {children}
      </div>
    </details>
  );
}
