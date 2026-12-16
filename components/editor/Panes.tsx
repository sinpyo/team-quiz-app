'use client';

import { ArrowDown, ArrowUp, Copy, ListTodo, Music, Plus, Sparkles, Trash2 } from 'lucide-react';

import { ROUND_COLORS, roundColor } from '@/lib/colors';
import { roundKind, type RoundKind } from '@/lib/kinds';
import { vars } from '@/lib/css';
import type { PreviewTarget } from '@/lib/previewTarget';
import type { Pack, Question } from '@/lib/types';
import { cheersOf } from '@/lib/cheers';
import { titlesOf, type Zone } from './blocks';
import { Area, Field, Text } from './Field';
import { PresetGrid } from './Picker';
import type { Preset } from './presets';
import { QuestionCard } from './QuestionCard';
import { IconButton } from '../ui/IconButton';

interface Common {
  pack: Pack;
  onSet: (path: string, raw: string) => void;
  /** 이 칸을 만지면 미리보기가 그 장으로 갑니다 */
  onFocusTarget: (t: PreviewTarget) => void;
  /** 지금 미리보기에 보이는 장 — 그 칸에 은은한 테두리와 '미리보기' 꼬리표를 붙입니다 */
  focus: PreviewTarget;
}

/** 미리보기에 보이는 칸이면 data-pv 를 붙입니다 (editor.css) */
export const pvMark = (on: boolean) => (on ? { 'data-pv': '' } : {});

/* ── 표지 · 앞뒤 장 ───────────────────────────────── */

interface CoverProps extends Common {
  onAddCheer: () => void;
  onDelCheer: (i: number) => void;
  onAddCard: () => void;
  onDelCard: (i: number) => void;
}

export function CoverPane({ pack, onSet, onFocusTarget, focus, onAddCheer, onDelCheer, onAddCard, onDelCard }: CoverProps) {
  const cheers = cheersOf(pack);
  const f = pack.finale || {};
  const watch = (t: PreviewTarget) => ({
    onFocusCapture: () => onFocusTarget(t),
    onPointerDown: () => onFocusTarget(t),
    ...pvMark(focus.type === t.type && (t.type !== 'cheer' || (focus.type === 'cheer' && focus.i === t.i))),
  });

  return (
    <>
      <div className="card" {...watch({ type: 'cover' })}>
        <div className="card-h">
          <h2>표지</h2>
        </div>
        <div className="grid two">
          <Field label="제목">
            <Text path="title" value={pack.title || ''} onSet={onSet} />
          </Field>
          <Field label="작은 머리글" hint="제목 위 작은 글씨">
            <Text path="kicker" value={pack.kicker || ''} onSet={onSet} />
          </Field>
          <Field label="한 줄 설명">
            <Text path="lede" value={pack.lede || ''} onSet={onSet} />
          </Field>
          <Field label="제목 위 그림" hint="이모티콘 하나, 없어도 됩니다">
            <Text path="face" value={pack.face || ''} onSet={onSet} />
          </Field>
        </div>
      </div>

      {/* 표지 다음 장 — 기본은 없고, 원하면 한 장씩 넣습니다 */}
      {cheers.map((c, i) => (
        <div className="card" key={i} data-cheer={i} {...watch({ type: 'cheer', i })}>
          <div className="card-h">
            <h2>표지 다음 장 {i + 1}</h2>
            <div className="tools">
              <IconButton className="btn sm text danger" icon={Trash2} label={`표지 다음 장 ${i + 1} 빼기`} onClick={() => onDelCheer(i)} />
            </div>
          </div>
          <div className="grid">
            <div className="grid two">
              <Field label="큰 글씨" hint="예: 다 같이 한 잔!">
                <Text path={`cheers.${i}.head`} value={c.head || ''} onSet={onSet} />
              </Field>
              <Field label="작은 머리글" hint="큰 글씨 위 작은 글씨">
                <Text path={`cheers.${i}.kicker`} value={c.kicker || ''} onSet={onSet} />
              </Field>
            </div>
            <Field label="설명" hint="여러 줄로 적을 수 있습니다">
              <Area path={`cheers.${i}.foot`} value={c.foot || ''} onSet={onSet} rows={3} />
            </Field>
          </div>
        </div>
      ))}
      <div className="addbar pages">
        <button type="button" className="add-q" onClick={onAddCheer}>
          <Plus size={20} strokeWidth={1.75} aria-hidden="true" />
          표지 다음 장 추가
        </button>
      </div>

      <div className="card" {...watch({ type: 'finale' })}>
        <div className="card-h">
          <h2>마지막 장</h2>
        </div>
        <div className="grid">
          <div className="grid two">
            <Field label="작은 머리글">
              <Text path="finale.kicker" value={f.kicker || ''} onSet={onSet} />
            </Field>
            <Field label="제목">
              <Text path="finale.head" value={f.head || ''} onSet={onSet} />
            </Field>
          </div>
          <Field label="맺음말">
            <Text path="finale.foot" value={f.foot || ''} onSet={onSet} />
          </Field>
        </div>
        <h3>다음에 할 게임</h3>
        <div className="grid">
          {(f.cards || []).map((c, i) => (
            <div className="step-row" key={i}>
              <div className="face">
                <Field label="그림">
                  <Text path={`finale.cards.${i}.face`} value={c.face || ''} onSet={onSet} />
                </Field>
              </div>
              <div className="grow">
                <Field label="이름">
                  <Text path={`finale.cards.${i}.name`} value={c.name || ''} onSet={onSet} />
                </Field>
              </div>
              <div className="grow x2">
                <Field label="설명">
                  <Text path={`finale.cards.${i}.desc`} value={c.desc || ''} onSet={onSet} />
                </Field>
              </div>
              <IconButton className="btn sm text danger" icon={Trash2} label={`${i + 1}번 게임 삭제`} onClick={() => onDelCard(i)} />
            </div>
          ))}
          <IconButton className="btn sm secondary" icon={Plus} label="게임 추가" onClick={onAddCard}>
            게임 추가
          </IconButton>
        </div>
      </div>
    </>
  );
}

/* ── 라운드 색 고르기 ─────────────────────────────── */

/** KRDS 색 16가지 중에서 고릅니다. 다른 색이 필요하면 맨 끝 칸에서 직접 고를 수 있습니다
    (너무 밝은 색은 흰 바탕에서 읽히도록 화면에 그릴 때 알아서 어둡게 합니다) */
function ColorPicker({ path, value, onSet }: { path: string; value: string; onSet: (path: string, raw: string) => void }) {
  const cur = roundColor(value);
  const custom = !ROUND_COLORS.some((c) => c.hex === cur);
  return (
    <div className="field">
      <span>색</span>
      <div className="swatches" role="radiogroup" aria-label="라운드 색">
        {ROUND_COLORS.map((c) => (
          <button
            key={c.hex}
            type="button"
            role="radio"
            aria-checked={c.hex === cur}
            aria-label={c.name}
            title={c.name}
            style={vars({ '--sw': c.hex })}
            onClick={() => onSet(path, c.hex)}
          />
        ))}
        <label className={'custom' + (custom ? ' on' : '')} title="직접 고르기" style={vars({ '--sw': cur })}>
          <input type="color" value={cur} aria-label="색 직접 고르기" onChange={(e) => onSet(path, e.target.value)} />
          직접
        </label>
      </div>
    </div>
  );
}

/* ── 라운드 하나 ──────────────────────────────────── */

interface RoundProps extends Common {
  ri: number;
  open: Set<string>;
  onToggleQ: (id: string) => void;
  onPut: (path: string, value: unknown) => void;
  onPatchQ: (i: number, fn: (it: Question) => Question) => void;
  onMoveQ: (i: number, dir: number) => void;
  onDupQ: (i: number) => void;
  onDelQ: (i: number) => void;
  /** 마지막 문제 모양으로 하나 더 */
  onAddSame: () => void;
  /** '게임 한 장' 라운드에서 예시를 고를 때 */
  onAddPreset: (p: Preset) => void;
  /** 라운드 종류 바꾸기 (문제 ↔ 노래) */
  onChangeKind: (k: RoundKind) => void;
  /** AI 로 문제 더하기 */
  onAddAi?: () => void;
  onMoveRound: (dir: number) => void;
  onDupRound: () => void;
  onDelRound: () => void;
  onFocusQ: (qid: string, zone: Zone) => void;
}

export function RoundPane(props: RoundProps) {
  const { pack, ri, onSet, onFocusTarget, focus, open, onToggleQ, onPut, onPatchQ, onMoveQ, onDupQ, onDelQ } = props;
  const { onAddSame, onAddPreset, onAddAi, onChangeKind, onMoveRound, onDupRound, onDelRound, onFocusQ } = props;
  const r = pack.rounds[ri];
  if (!r) return null;
  const qs: Question[] = r.q || [];
  const titles = titlesOf(qs);
  const kind = roundKind(r);
  const watchRound = {
    onFocusCapture: () => onFocusTarget({ type: 'round', ri }),
    onPointerDown: () => onFocusTarget({ type: 'round', ri }),
  };

  return (
    <>
      <div className="card round-card" {...watchRound} {...pvMark(focus.type === 'round' && focus.ri === ri)}>
        <div className="card-h">
          <h2>
            라운드 {ri + 1}
            <span className="badge">{qs.length ? `문제 ${qs.length}개` : '게임 한 장'}</span>
          </h2>
          <div className="tools">
            <IconButton className="btn sm text" icon={ArrowUp} label="라운드 위로 옮기기" onClick={() => onMoveRound(-1)} />
            <IconButton className="btn sm text" icon={ArrowDown} label="라운드 아래로 옮기기" onClick={() => onMoveRound(1)} />
            <IconButton className="btn sm text" icon={Copy} label="라운드 복제" onClick={onDupRound} />
            <IconButton className="btn sm text danger" icon={Trash2} label="라운드 삭제" onClick={onDelRound} />
          </div>
        </div>

        <div className="grid">
          <div className="grid two">
            <Field label="라운드 이름">
              <Text path={`rounds.${ri}.t`} value={r.t || ''} onSet={onSet} />
            </Field>
            <Field label="꼬리표" hint="이름 위 작은 글씨. 없어도 됩니다">
              <Text path={`rounds.${ri}.tag`} value={r.tag || ''} onSet={onSet} />
            </Field>
          </div>
          <ColorPicker path={`rounds.${ri}.c`} value={r.c || ''} onSet={onSet} />
          <Field label="하는 방법" hint="라운드 표지에 나옵니다">
            <Area path={`rounds.${ri}.how`} value={r.how || ''} onSet={onSet} rows={3} />
          </Field>
          <Field label="벌칙">
            <Text path={`rounds.${ri}.pen`} value={r.pen || ''} onSet={onSet} />
          </Field>
        </div>
      </div>

      {qs.length ? (
        <>
          <div className="list-h">
            <h2>문제 {qs.length}개</h2>
            {kind ? (
              <div className="seg kind-seg" role="radiogroup" aria-label="라운드 종류">
                {(
                  [
                    ['free', '문제', ListTodo, '블록을 쌓아 만드는 문제'],
                    ['song', '노래', Music, '문제마다 유튜브 링크로 노래를 틀어 줍니다'],
                  ] as const
                ).map(([k, n, Icon, tip]) => (
                  <button
                    key={k}
                    type="button"
                    role="radio"
                    aria-checked={kind === k}
                    className={kind === k ? 'on' : ''}
                    data-tip={tip}
                    onClick={() => kind !== k && onChangeKind(k)}
                  >
                    <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
                    {n}
                  </button>
                ))}
              </div>
            ) : null}
          </div>
          {qs.map((it, i) => (
            <QuestionCard
              key={it.id ?? i}
              it={it}
              title={titles[i]}
              kind={kind ?? 'free'}
              i={i}
              ri={ri}
              open={open.has(it.id ?? String(i))}
              pv={focus.type === 'q' && !!it.id && focus.qid === it.id}
              onToggle={() => {
                onToggleQ(it.id ?? String(i));
                if (it.id) onFocusQ(it.id, 'show');
              }}
              onPut={onPut}
              onPatch={onPatchQ}
              onMove={onMoveQ}
              onDup={onDupQ}
              onDel={onDelQ}
              onFocusZone={(z) => it.id && onFocusQ(it.id, z)}
            />
          ))}
          <div className="addbar">
            <button type="button" className="add-q" onClick={onAddSame}>
              <Plus size={20} strokeWidth={1.75} aria-hidden="true" />
              {kind === 'song' ? '노래 문제 추가' : '문제 추가'}
            </button>
            {onAddAi ? (
              <IconButton className="btn secondary ai-q" icon={Sparkles} label="AI로 문제 만들기" onClick={onAddAi}>
                AI로 만들기
              </IconButton>
            ) : null}
          </div>
        </>
      ) : (
        <div className="card solo-card">
          <div className="card-h">
            <h2>지금은 &lsquo;게임 한 장&rsquo; 라운드입니다</h2>
          </div>
          <p className="sub">
            위에 적은 이름, 하는 방법, 벌칙이 라운드 표지 한 장으로 나오고, 그 화면에서 이긴 팀을 고릅니다.
            줄자 맞추기처럼 화면이 필요 없는 게임이면 이대로 두세요. 문제 화면이 필요하면 아래에서 고르세요.
          </p>
          <PresetGrid compact onPick={(p) => onAddPreset(p)} />
        </div>
      )}
    </>
  );
}
