'use client';

import { Sparkles, X } from 'lucide-react';
import { useEffect, useRef } from 'react';

import { IconButton } from '../ui/IconButton';

import { PRESETS, SOLO, type Preset } from './presets';

/** 유형 카드 목록. 창 안에서도, 빈 라운드 화면에서도 씁니다 */
export function PresetGrid({ onPick, compact }: { onPick: (p: Preset) => void; compact?: boolean }) {
  return (
    <div className={'presets' + (compact ? ' compact' : '')}>
      {PRESETS.map((p) => (
        <button key={p.id} type="button" className={'preset' + (p.kind === 'song' ? ' song' : '')} onClick={() => onPick(p)}>
          <b>
            {p.name}
            {p.kind === 'song' ? <span className="badge">노래 라운드</span> : null}
          </b>
          <span className="d">{p.desc}</span>
          {p.ex && !compact ? <span className="ex">{p.ex}</span> : null}
        </button>
      ))}
    </div>
  );
}

interface Props {
  /** round 면 '게임 한 장' 도 고를 수 있습니다 */
  mode: 'round' | 'question';
  onPick: (p: Preset | null) => void;
  onClose: () => void;
  /** round 일 때 'AI로 라운드 만들기' 를 엽니다 */
  onAi?: () => void;
}

/** 무엇을 추가할지 고르는 창 (KRDS 창 — 흰 바탕, 제목, 75% 덮개) */
export function Picker({ mode, onPick, onClose, onAi }: Props) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    box.current?.querySelector<HTMLButtonElement>('button.preset, button.solo')?.focus();
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-bg" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="picker-h" ref={box}>
        <div className="modal-h">
          <div>
            <h2 id="picker-h">{mode === 'round' ? '어떤 라운드를 넣을까요?' : '어떤 문제를 넣을까요?'}</h2>
            <p>
              {mode === 'round'
                ? '예시는 블록을 미리 채워 주는 출발점입니다. 문제마다 블록을 마음대로 넣고 뺄 수 있습니다.'
                : '예시는 블록을 미리 채워 주는 출발점입니다. 고른 뒤에도 블록을 마음대로 넣고 뺄 수 있습니다.'}
            </p>
          </div>
          <IconButton className="btn sm text" icon={X} size={20} label="닫기" onClick={onClose} />
        </div>

        {mode === 'round' && onAi ? (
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
        {mode === 'round' ? (
          <>
            <h3>화면 한 장으로 하는 게임</h3>
            <button type="button" className="solo" onClick={() => onPick(null)}>
              <span>
                <b>{SOLO.name}</b>
                <span className="d">{SOLO.desc}</span>
                <span className="ex">{SOLO.ex}</span>
              </span>
            </button>
            <h3>문제가 이어지는 라운드, 예시로 시작</h3>
          </>
        ) : null}
        <PresetGrid onPick={onPick} />
      </div>
    </div>
  );
}
