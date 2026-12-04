'use client';

import type { LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';

/* 아이콘 단추.
   - 아이콘만 있으면: 화면 낭독기용 aria-label 과, 마우스를 올리거나 키보드로 고르면 뜨는 말풍선(data-tip)
   - 글자가 같이 있으면: 글자가 곧 이름이라 말풍선을 띄우지 않습니다 (tip 을 따로 주면 그 설명을 띄움) */

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  icon: LucideIcon;
  /** 무엇을 하는 단추인지 */
  label: string;
  /** 아이콘 옆에 보일 글자 (없으면 아이콘만) */
  children?: React.ReactNode;
  /** 글자가 있어도 덧붙일 설명 말풍선 */
  tip?: string;
  /** 말풍선 자리 — 맨 위 막대처럼 위에 공간이 없으면 below */
  tipAt?: 'above' | 'below';
  size?: number;
};

export function IconButton({
  icon: Icon,
  label,
  children,
  tip,
  tipAt,
  size = 18,
  className = 'btn xs text',
  ...rest
}: Props) {
  const only = children === undefined || children === null || children === false;
  const bubble = only ? label : tip;
  return (
    <button
      type="button"
      className={className + (only ? ' icon' : ' with-icon')}
      aria-label={only ? label : undefined}
      data-tip={bubble || undefined}
      data-tip-at={bubble && tipAt ? tipAt : undefined}
      {...rest}
    >
      <Icon size={size} strokeWidth={1.75} aria-hidden="true" />
      {only ? null : children}
    </button>
  );
}

/** 단추 글자 앞에 붙이는 아이콘 — 링크 등 IconButton 을 못 쓰는 곳 */
export function Ico({ icon: Icon, size = 18 }: { icon: LucideIcon; size?: number }) {
  return <Icon size={size} strokeWidth={1.75} aria-hidden="true" className="ico" />;
}
