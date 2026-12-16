'use client';

import { Ban, Grid3x3, Grip, PartyPopper, Pipette, Sparkles, type LucideIcon } from 'lucide-react';

import { BRAND, ROUND_COLORS, roundColor } from '@/lib/colors';
import { vars } from '@/lib/css';
import { BACKDROPS, EFFECTS, PATTERNS, THEMES, fitBackdrop, resolveLook, sameLook } from '@/lib/looks';
import type { Look, Pack } from '@/lib/types';

/** 꾸미기 화면에서 미리보기로 볼 장 */
export type Sample = 'cover' | 'round' | 'q' | 'answer' | 'finale';

const SAMPLES: [Sample, string][] = [
  ['cover', '표지'],
  ['round', '라운드 표지'],
  ['q', '문제'],
  ['answer', '정답'],
  ['finale', '마지막 장'],
];

const PATTERN_ICON: Record<string, LucideIcon> = {
  '': Ban,
  dots: Grip,
  grid: Grid3x3,
  confetti: PartyPopper,
  stars: Sparkles,
};

interface Props {
  pack: Pack;
  /** 꾸미기 값 바꾸기. typing 은 색 고르는 칸을 끄는 동안처럼 잇달아 바뀔 때 — 되돌리기에 한 번만 담습니다 */
  onLook: (patch: Partial<Look>, typing?: string) => void;
  /** 지금 미리보기에 보이는 장 */
  sample: Sample | null;
  onSample: (s: Sample) => void;
  hasRound: boolean;
  hasQ: boolean;
}

/** 한 번에 꾸미기를 고르면 바탕 · 빛 · 무늬 · 색을 모두 그 묶음으로 바꿉니다 (단축키 안내는 그대로) */
const CLEAR: Partial<Look> = { bg: undefined, pattern: undefined, accent: undefined, fx: undefined };

/* 퀴즈 화면 꾸미기 — 한 번에 꾸미기, 바탕, 빛 효과, 무늬, 강조 색, 표지의 단축키 안내.
   값은 pack.look 에 들어가고, 오른쪽 미리보기와 퀴즈 화면이 같은 값으로 그립니다 (lib/looks.ts) */
export function LookPane({ pack, onLook, sample, onSample, hasRound, hasQ }: Props) {
  const look = pack.look || {};
  const bg = look.bg || 'white';
  const custom = !BACKDROPS.some((b) => b.id === bg);
  const fitted = custom ? fitBackdrop(bg) : null;
  const moved = !!fitted && fitted.base.toLowerCase() !== bg.toLowerCase();
  const ac = look.accent ? roundColor(look.accent) : BRAND;
  const acCustom = !ROUND_COLORS.some((c) => c.hex === ac);
  const off = (s: Sample) => (s === 'round' && !hasRound) || ((s === 'q' || s === 'answer') && !hasQ);
  const fx = look.fx || 'glow';
  // 빛 효과 고르기 칸은 지금 고른 바탕 위에 그려서 보여 줍니다
  const cur = resolveLook(look);

  return (
    <>
      <div className="card look-card">
        <div className="card-h">
          <h2>퀴즈 화면 꾸미기</h2>
          {pack.look ? (
            <div className="tools">
              <button
                type="button"
                className="btn sm text"
                onClick={() => onLook({ ...CLEAR, hideKeys: undefined })}
              >
                처음대로
              </button>
            </div>
          ) : null}
        </div>
        <p className="sub">고른 꾸밈은 퀴즈의 모든 장에 함께 들어갑니다. 아래에서 미리보기로 볼 장을 바꿔 가며 확인하세요.</p>
        <div className="seg sample-seg" role="radiogroup" aria-label="미리보기로 볼 장">
          {SAMPLES.map(([k, n]) => (
            <button
              key={k}
              type="button"
              role="radio"
              aria-checked={sample === k}
              className={sample === k ? 'on' : ''}
              disabled={off(k)}
              title={off(k) ? (k === 'round' ? '라운드를 넣으면 볼 수 있습니다' : '문제를 넣으면 볼 수 있습니다') : undefined}
              onClick={() => onSample(k)}
            >
              {n}
            </button>
          ))}
        </div>
      </div>

      <div className="card look-card">
        <div className="card-h">
          <h2>한 번에 꾸미기</h2>
        </div>
        <p className="sub">잘 어울리는 바탕, 빛, 무늬, 색을 묶어 두었습니다. 고른 뒤 아래에서 하나씩 더 바꿔도 됩니다.</p>
        <div className="themes" role="radiogroup" aria-label="한 번에 꾸미기">
          {THEMES.map((t) => {
            const r = resolveLook(t.look);
            return (
              <button
                key={t.id}
                type="button"
                role="radio"
                aria-checked={sameLook(look, t.look)}
                className={'theme ' + r.tone}
                data-fx={r.fx}
                style={vars({ '--tile': r.image || r.base, '--tac': r.accent || BRAND })}
                onClick={() => onLook({ ...CLEAR, ...t.look })}
              >
                <span className="mini" aria-hidden="true">
                  <b>가</b>
                  <i />
                </span>
                <b>{t.name}</b>
              </button>
            );
          })}
        </div>
      </div>

      <div className="card look-card">
        <div className="card-h">
          <h2>바탕</h2>
        </div>
        <p className="sub">어두운 바탕을 고르면 글자와 칸 색이 알아서 밝게 바뀝니다.</p>
        <div className="bgs" role="radiogroup" aria-label="바탕">
          {BACKDROPS.map((b) => (
            <button
              key={b.id}
              type="button"
              role="radio"
              aria-checked={bg === b.id}
              className={'bgt ' + b.tone}
              style={vars({ '--tile': b.image || b.base })}
              onClick={() => onLook({ bg: b.id === 'white' ? undefined : b.id })}
            >
              <span className="mini" aria-hidden="true">
                가<i />
              </span>
              <b>{b.name}</b>
            </button>
          ))}
          <label
            className={'bgt custom ' + (fitted?.tone ?? 'light') + (custom ? ' on' : '')}
            style={vars({ '--tile': fitted?.base ?? '#ffffff' })}
            title="바탕 색 직접 고르기"
          >
            <span className="mini" aria-hidden="true">
              <Pipette size={18} strokeWidth={1.75} />
            </span>
            <b>직접 고르기</b>
            <input
              type="color"
              value={custom ? bg : '#ffffff'}
              aria-label="바탕 색 직접 고르기"
              onChange={(e) => onLook({ bg: e.target.value }, 'look.bg')}
            />
          </label>
        </div>
        {moved ? (
          <p className="look-note">
            글자가 잘 읽히도록 고른 색을 조금 {fitted!.tone === 'light' ? '밝게' : '어둡게'} 바꿔서 씁니다.
          </p>
        ) : null}
      </div>

      <div className="card look-card">
        <div className="card-h">
          <h2>빛 효과</h2>
        </div>
        <p className="sub">장마다 그 장의 색으로 바탕에 빛이 번집니다. 라운드가 바뀌면 빛 색도 따라 바뀝니다.</p>
        <div className="fxs" role="radiogroup" aria-label="빛 효과">
          {EFFECTS.map((e) => (
            <button
              key={e.id}
              type="button"
              role="radio"
              aria-checked={fx === e.id}
              className={'fxt ' + cur.tone}
              data-fx={e.id}
              title={e.desc}
              style={vars({ '--tile': cur.image || cur.base, '--tac': ac })}
              onClick={() => onLook({ fx: e.id === 'glow' ? undefined : e.id })}
            >
              <span className="mini" aria-hidden="true">
                <b>가</b>
              </span>
              <b>
                {e.name}
                {e.id === 'glow' ? <small> 기본</small> : null}
              </b>
            </button>
          ))}
        </div>
      </div>

      <div className="card look-card">
        <div className="card-h">
          <h2>무늬</h2>
        </div>
        <p className="sub">바탕 위에 아주 옅게 깔립니다. 글자를 가리지 않습니다.</p>
        <div className="pats" role="radiogroup" aria-label="바탕 무늬">
          {PATTERNS.map((p) => {
            const Icon = PATTERN_ICON[p.id] ?? Ban;
            const on = (look.pattern || '') === p.id;
            return (
              <button
                key={p.id || 'none'}
                type="button"
                role="radio"
                aria-checked={on}
                className="patt"
                onClick={() => onLook({ pattern: p.id || undefined })}
              >
                <Icon size={20} strokeWidth={1.75} aria-hidden="true" />
                {p.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="card look-card">
        <div className="card-h">
          <h2>강조 색</h2>
        </div>
        <p className="sub">
          표지, 목차, 팀 이름, 결과, 마지막 장과 진행 막대, 단추에 씁니다. 라운드 장은 라운드마다 고른 색을 그대로 씁니다.
        </p>
        <div className="swatches" role="radiogroup" aria-label="강조 색">
          {ROUND_COLORS.map((c) => {
            const name = c.hex === BRAND ? `${c.name} (기본)` : c.name;
            return (
              <button
                key={c.hex}
                type="button"
                role="radio"
                aria-checked={c.hex === ac}
                aria-label={name}
                title={name}
                style={vars({ '--sw': c.hex })}
                onClick={() => onLook({ accent: c.hex === BRAND ? undefined : c.hex })}
              />
            );
          })}
          <label className={'custom' + (acCustom ? ' on' : '')} title="직접 고르기" style={vars({ '--sw': ac })}>
            <input
              type="color"
              value={ac}
              aria-label="강조 색 직접 고르기"
              onChange={(e) => onLook({ accent: e.target.value }, 'look.accent')}
            />
            직접
          </label>
        </div>
      </div>

      <div className="card look-card">
        <div className="card-h">
          <h2>표지</h2>
        </div>
        <label className="look-check">
          <input
            type="checkbox"
            checked={!look.hideKeys}
            onChange={(e) => onLook({ hideKeys: e.target.checked ? undefined : true })}
          />
          <span>
            <b>단축키 안내 보이기</b>
            <small>표지 아래의 &lsquo;→ 정답 공개 / 다음, M 라운드 이동&rsquo; 같은 안내입니다. 모두가 보는 화면에서 감추고 싶으면 끄세요.</small>
          </span>
        </label>
      </div>
    </>
  );
}
