'use client';

import { vars } from '@/lib/css';
import type { Built } from '@/lib/buildSlides';
import type { Pack } from '@/lib/types';

interface Props {
  built: Built;
  pack: Pack;
  on: boolean;
  onGo: (i: number) => void;
  onClose: () => void;
  /** 고칠 수 있는 사람이면 문제 고치기 주소 */
  editHref?: string | null;
  /** 보기 권한만 있는 사람에게 내주는 '내 문제집으로 복사' */
  onCopy?: (() => void) | null;
  copying?: boolean;
}

/** M 키로 여는 라운드 이동 창 */
export function Menu({ built, pack, on, onGo, onClose, editHref = null, onCopy = null, copying = false }: Props) {
  const { rounds, roundStart, tocAt, stopAt, teamsAt, statsAt, finaleAt } = built;
  const go = (i: number) => {
    onGo(i);
    onClose();
  };

  return (
    <div
      id="menu"
      className={on ? 'on' : undefined}
      role="dialog"
      aria-labelledby="menu-h"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="panel">
        <div className="panel-h">
          <h2 id="menu-h">라운드 이동</h2>
          <button type="button" className="close" onClick={onClose}>
            닫기
          </button>
        </div>
        <ul>
          <li>
            <button type="button" onClick={() => go(0)}>
              표지
            </button>
          </li>
          <li>
            <button type="button" onClick={() => go(tocAt)}>
              목차
            </button>
          </li>
          {stopAt >= 0 ? (
            <li>
              <button type="button" onClick={() => go(stopAt)}>
                {pack.stop?.head || '규칙'}
              </button>
            </li>
          ) : null}
          <li>
            <button type="button" onClick={() => go(teamsAt)}>
              팀 이름 정하기
            </button>
          </li>
          <li className="sep" role="separator" />
          {rounds.map((r) => (
            <li key={r.n}>
              <button type="button" style={vars({ '--jc': r.c })} onClick={() => go(roundStart[r.n])}>
                <i>{r.n}</i>
                {r.t}
              </button>
            </li>
          ))}
          <li className="sep" role="separator" />
          <li>
            <button type="button" onClick={() => go(statsAt)}>
              최종 결과
            </button>
          </li>
          <li>
            <button type="button" onClick={() => go(finaleAt)}>
              다음 순서 예고
            </button>
          </li>
          {editHref || onCopy ? <li className="sep" role="separator" /> : null}
          {editHref ? (
            <li>
              <a href={editHref}>
                문제 고치기 <kbd>E</kbd>
              </a>
            </li>
          ) : onCopy ? (
            <li>
              {/* 보기 권한만 있는 사람은 못 고칩니다. 대신 자기 것으로 베껴 갈 수 있습니다 */}
              <button type="button" onClick={onCopy} disabled={copying}>
                {copying ? '복사하는 중…' : '내 문제집으로 복사'}
              </button>
            </li>
          ) : null}
        </ul>
      </div>
    </div>
  );
}
