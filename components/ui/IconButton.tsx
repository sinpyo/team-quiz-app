'use client';

import type { LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';

/* 아이콘 단추. 아이콘만 있는 단추는 화면 낭독기를 위해 label 을 꼭 받고,
   마우스를 올리면 같은 글이 뜨게 합니다. 글자를 같이 쓰면 children 으로 넣습니다. */

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  icon: LucideIcon;
  /** 무엇을 하는 단추인지 — aria-label 과 title */
  label: string;
  /** 아이콘 옆에 보일 글자 (없으면 아이콘만) */
  children?: React.ReactNode;
  size?: number;
};

export function IconButton({ icon: Icon, label, children, size = 18, className = 'btn xs text', ...rest }: Props) {
  const only = children === undefined || children === null;
  return (
    <button
      type="button"
      className={className + (only ? ' icon' : ' with-icon')}
      aria-label={only ? label : undefined}
      title={label}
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
