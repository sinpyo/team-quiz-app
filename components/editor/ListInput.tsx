'use client';

import { Plus, X } from 'lucide-react';

import { IconButton } from '../ui/IconButton';

/* 여러 칸짜리 입력 — 보기처럼 글자 여러 개, 또는 여러 줄 정답(이름과 내용 짝) */

interface StringsProps {
  value: string[];
  addLabel: string;
  placeholder?: (i: number) => string;
  onType: (next: string[]) => void;
  /** 칸을 넣고 빼는 것은 되돌리기에 한 번씩 담습니다 */
  onShape: (next: string[]) => void;
}

export function StringsInput({ value, addLabel, placeholder, onType, onShape }: StringsProps) {
  return (
    <div className="list-in">
      {value.map((v, i) => (
        <div className="li" key={i}>
          <input
            type="text"
            value={v}
            placeholder={placeholder?.(i)}
            onChange={(e) => onType(value.map((x, k) => (k === i ? e.target.value : x)))}
          />
          <IconButton className="btn sm text" icon={X} label={`${i + 1}번째 칸 빼기`} onClick={() => onShape(value.filter((_, k) => k !== i))} />
        </div>
      ))}
      <IconButton className="btn sm secondary" icon={Plus} label={addLabel} onClick={() => onShape([...value, ''])}>
        {addLabel}
      </IconButton>
    </div>
  );
}

interface PairsProps {
  value: [string, string][];
  onType: (next: [string, string][]) => void;
  onShape: (next: [string, string][]) => void;
}

export function PairsInput({ value, onType, onShape }: PairsProps) {
  const put = (i: number, side: 0 | 1, v: string) =>
    onType(value.map((row, k) => (k === i ? ((side === 0 ? [v, row[1]] : [row[0], v]) as [string, string]) : row)));
  return (
    <div className="list-in">
      {value.map(([k, v], i) => (
        <div className="li pair" key={i}>
          <input type="text" className="k" value={k} placeholder="이름" onChange={(e) => put(i, 0, e.target.value)} />
          <input type="text" value={v} placeholder="내용" onChange={(e) => put(i, 1, e.target.value)} />
          <IconButton className="btn sm text" icon={X} label={`${i + 1}번째 줄 빼기`} onClick={() => onShape(value.filter((_, n) => n !== i))} />
        </div>
      ))}
      <IconButton className="btn sm secondary" icon={Plus} label="줄 추가" onClick={() => onShape([...value, ['', '']])}>
        줄 추가
      </IconButton>
    </div>
  );
}
