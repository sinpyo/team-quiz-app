'use client';

import { Sparkles, X } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { IconButton } from '../ui/IconButton';

import { PRESETS, SOLO, type Preset } from './presets';

/** 라운드 고르기 카드 셋 — 문제 라운드 / 노래 라운드 / 게임 한 장.
    창 안에서도, 빈 라운드 화면에서도 씁니다. onSolo 가 없으면 '게임 한 장' 은 빼고 보여 줍니다 */
export function PresetGrid({
  onPick,
  onSolo,
  compact,
}: {
  onPick: (p: Preset) => void;
  onSolo?: () => void;
  compact?: boolean;
}) {
  return (
    <div className={'presets' + (compact ? ' compact' : '')}>
      {PRESETS.map((p) => (
        <button key={p.id} type="button" className={'preset' + (p.kind === 'song' ? ' song' : '')} onClick={() => onPick(p)}>
          <span className="pface" aria-hidden="true">
            {p.face}
          </span>
          <b>{p.name}</b>
          <span className="d">{p.desc}</span>
          {p.ex && !compact ? <span className="ex">{p.ex}</span> : null}
        </button>
      ))}
      {onSolo ? (
        <button type="button" className="preset solo" onClick={onSolo}>
          <span className="pface" aria-hidden="true">
            {SOLO.face}
          </span>
          <b>{SOLO.name}</b>
          <span className="d">{SOLO.desc}</span>
          {!compact ? <span className="ex">{SOLO.ex}</span> : null}
        </button>
      ) : null}
    </div>
  );
}

interface Props {
  /** null 이면 '게임 한 장' */
  onPick: (p: Preset | null) => void;
  onClose: () => void;
  /** 'AI로 라운드 만들기' 를 엽니다 */
  onAi?: () => void;
}

/** 라운드 추가 창 (KRDS 창 — 흰 바탕, 제목, 75% 덮개) */
export function Picker({ onPick, onClose, onAi }: Props) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    box.current?.querySelector<HTMLButtonElement>('button.preset')?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="picker-h" ref={box}>
        <div className="modal-h">
          <div>
            <h2 id="picker-h">어떤 라운드를 넣을까요?</h2>
            <p>문제가 글인지, 초성인지, 이모티콘인지는 라운드를 만든 뒤 문제마다 고릅니다.</p>
          </div>
          <IconButton className="btn sm text" icon={X} size={20} label="닫기" onClick={onClose} />
        </div>

        <div className="modal-b">
          {onAi ? (
            <div className="ai-start">
              <span>
                <b>AI로 라운드 만들기</b>
                <span className="d">모양과 주제만 정하면 라운드 이름, 하는 방법, 문제까지 만들어 줍니다</span>
              </span>
              <IconButton className="btn sm primary" icon={Sparkles} label="AI로 라운드 만들기" onClick={onAi}>
                AI로 만들기
              </IconButton>
            </div>
          ) : null}
          <PresetGrid onPick={onPick} onSolo={() => onPick(null)} />
        </div>
      </div>
    </div>
  );
}
