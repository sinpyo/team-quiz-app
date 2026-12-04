'use client';

import { ArrowDown, ArrowUp, CircleCheckBig, Copy, Eye, MessageSquareText, Plus, Trash2, Type, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { FIXED, allowedBlocks, hasBlock, strayBlocks, type RoundKind } from '@/lib/kinds';
import type { Glyph, Question } from '@/lib/types';
import { IconButton } from '../ui/IconButton';
import { BLOCKS, peekOf, type BlockDef, type BlockId, type Zone } from './blocks';
import { Area, Text } from './Field';
import { PairsInput, StringsInput } from './ListInput';
import { FREE_PRESETS, type Preset } from './presets';
import { SongField } from './SongField';

/* 문제 카드 — 블록을 쌓아 문제를 만듭니다 (설문 만들기 도구처럼).
   '문제 화면' 과 '정답 공개' 두 칸에 블록을 넣고 빼고, 빈 문제는 예시로 한 번에 채울 수 있습니다.
   블록 순서는 퀴즈 화면에 그려지는 순서로 정해져 있어 옮기지 않습니다. */

const GLYPHS: { v: Glyph; n: string; ph: string }[] = [
  { v: 'cho', n: '초성', ph: '예: ㄱㅂㅈ' },
  { v: 'emoji', n: '이모티콘', ph: '예: 🐧🎬' },
  { v: 'sym', n: '기호와 글자', ph: '예: dB' },
];

const ZONES: { z: Zone; name: string; sub: string; icon: LucideIcon }[] = [
  { z: 'show', name: '문제 화면', sub: '넘기자마자 보이는 것', icon: Eye },
  { z: 'answer', name: '정답 공개', sub: '→ 키를 한 번 더 누르면 열립니다', icon: CircleCheckBig },
];

interface Props {
  it: Question;
  /** 이 라운드의 종류 — 노래 라운드에서만 노래 블록을 씁니다 */
  kind: RoundKind;
  i: number;
  ri: number;
  open: boolean;
  onToggle: () => void;
  /** 글자를 칠 때 */
  onPut: (path: string, value: unknown) => void;
  /** 블록을 붙이고 뗄 때 — 되돌리기에 한 번씩 담습니다 */
  onPatch: (i: number, fn: (it: Question) => Question) => void;
  onMove: (i: number, dir: number) => void;
  onDup: (i: number) => void;
  onDel: (i: number) => void;
  /** 이 문제의 어느 쪽을 만지고 있는지 — 미리보기가 따라옵니다 */
  onFocusZone: (zone: Zone) => void;
}

function Shell({
  def,
  onRemove,
  stray,
  children,
}: {
  def: BlockDef;
  /** 없으면 빼지 못하는 블록 (노래 라운드의 노래 링크) */
  onRemove?: () => void;
  /** 이 라운드에서 안 쓰는데 예전부터 남아 있는 블록 */
  stray?: boolean;
  children: ReactNode;
}) {
  const Icon = def.icon;
  return (
    <div className={'blk' + (stray ? ' stray' : '')} data-blk={def.id}>
      <div className="blk-h">
        <span className="blk-ico" aria-hidden="true">
          <Icon size={16} strokeWidth={1.75} />
        </span>
        <b>{def.name}</b>
        {stray ? <span className="badge">예전 블록</span> : null}
        {onRemove ? <IconButton icon={Trash2} label={def.name + ' 블록 빼기'} onClick={onRemove} className="btn xs text danger" /> : null}
      </div>
      {children}
    </div>
  );
}

/** '블록 추가' — 누르면 넣을 수 있는 블록이 아이콘과 설명으로 뜹니다 */
function AddBlock({ zone, options, onAdd }: { zone: Zone; options: BlockDef[]; onAdd: (b: BlockDef) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !box.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', away);
    document.addEventListener('keydown', esc);
    box.current?.querySelector<HTMLButtonElement>('.blk-menu button')?.focus();
    return () => {
      document.removeEventListener('pointerdown', away);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  if (!options.length) return null;
  return (
    <div className="add-blk" ref={box}>
      <button type="button" className="add-blk-btn" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
        {zone === 'show' ? '문제 화면에 블록 추가' : '정답 공개에 블록 추가'}
      </button>
      {open ? (
        <div className="blk-menu" role="menu">
          {options.map((b) => {
            const Icon = b.icon;
            return (
              <button
                key={b.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  onAdd(b);
                  setOpen(false);
                }}
              >
                <span className="ic">
                  <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span>
                  <b>{b.name}</b>
                  <span className="d">{b.hint}</span>
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

/** 아직 아무것도 안 적은 문제인지 — 그러면 예시로 채우기를 보여 줍니다 */
function isBlank(q: Question): boolean {
  const { id: _id, ...rest } = q;
  return Object.values(rest).every((v) =>
    Array.isArray(v) ? v.every((x) => (Array.isArray(x) ? x.every((y) => !y || y === '이름' || y === '설명') : !x)) : !v,
  );
}

/** 빈 문제를 예시 모양으로 — 초성, 이모티콘, 보기 고르기 등 */
function ExampleStrip({ onPick }: { onPick: (p: Preset) => void }) {
  return (
    <div className="ex-strip">
      <span>무엇으로 시작할까요?</span>
      <div className="ex-list">
        {FREE_PRESETS.map((p) => (
          <button key={p.id} type="button" className="ex" onClick={() => onPick(p)} data-tip={p.desc} data-tip-at="above">
            <span className="ex-ic" aria-hidden="true">
              {p.group === 'glyph' ? <Type size={18} strokeWidth={1.75} /> : <MessageSquareText size={18} strokeWidth={1.75} />}
            </span>
            <b>{p.name}</b>
            {p.ex ? <span>{p.ex}</span> : null}
          </button>
        ))}
      </div>
    </div>
  );
}

export function QuestionCard(props: Props) {
  const { it, kind, i, ri, open, onToggle, onPut, onPatch, onMove, onDup, onDel, onFocusZone } = props;
  const allowed = allowedBlocks(kind);
  const fixed = new Set<BlockId>(FIXED[kind]);
  const stray = new Set(strayBlocks(kind, it));
  const p = `rounds.${ri}.q.${i}.`;
  const peek = peekOf(it);

  const body = (id: BlockId): ReactNode => {
    switch (id) {
      case 'tag':
        return <Text path={p + 'tag'} value={it.tag ?? ''} onSet={onPut} placeholder="예: 보너스" />;
      case 'glyph': {
        const k = it.k ?? 'cho';
        const spec = GLYPHS.find((x) => x.v === k)!;
        return (
          <>
            <div className="seg" role="radiogroup" aria-label="큰 글자 종류">
              {GLYPHS.map((x) => (
                <button
                  key={x.v}
                  type="button"
                  role="radio"
                  aria-checked={k === x.v}
                  className={k === x.v ? 'on' : undefined}
                  onClick={() => onPatch(i, (q) => ({ ...q, k: x.v }))}
                >
                  {x.n}
                </button>
              ))}
            </div>
            <div className="glyph-row">
              <Text path={p + 'g'} value={it.g ?? ''} onSet={onPut} big placeholder={spec.ph} />
              <select
                aria-label="글자 크기"
                title="글자 크기"
                value={it.size || ''}
                onChange={(e) => onPut(p + 'size', e.target.value || undefined)}
              >
                <option value="">크기 자동</option>
                <option value="md">조금 작게</option>
                <option value="sm">작게</option>
              </select>
            </div>
          </>
        );
      }
      case 'song':
        return (
          <>
            <SongField it={it} path={p} onPut={onPut} onPatch={(fn) => onPatch(i, fn)} />
            <Text path={p + 'artText'} value={it.artText ?? ''} onSet={onPut} placeholder="사진 대신 글자를 띄우려면 (없어도 됩니다)" />
          </>
        );
      case 'q':
        return <Area path={p + 'q'} value={it.q ?? ''} onSet={onPut} rows={2} />;
      case 's':
        return <Text path={p + 's'} value={it.s ?? ''} onSet={onPut} placeholder="예: 먼저 손 드는 팀이 답합니다" />;
      case 'opts':
        return (
          <StringsInput
            value={it.opts ?? []}
            addLabel="보기 추가"
            placeholder={(n) => `보기 ${n + 1}`}
            onType={(v) => onPut(p + 'opts', v)}
            onShape={(v) => onPatch(i, (q) => ({ ...q, opts: v }))}
          />
        );
      case 'roles':
        return (
          <StringsInput
            value={it.roles ?? []}
            addLabel="역할 추가"
            placeholder={(n) => ['예: 제목', '예: 가수', '예: 한 소절'][n] ?? '역할'}
            onType={(v) => onPut(p + 'roles', v)}
            onShape={(v) => onPatch(i, (q) => ({ ...q, roles: v }))}
          />
        );
      case 'full':
        return <Area path={p + 'full'} value={it.full ?? ''} onSet={onPut} rows={4} />;
      case 'list':
        return (
          <PairsInput
            value={it.list ?? []}
            onType={(v) => onPut(p + 'list', v)}
            onShape={(v) => onPatch(i, (q) => ({ ...q, list: v }))}
          />
        );
      case 'a':
        return <Area path={p + 'a'} value={it.a ?? ''} onSet={onPut} rows={1} />;
      case 'note':
        return <Area path={p + 'note'} value={it.note ?? ''} onSet={onPut} rows={2} />;
    }
  };

  return (
    <div className="qcard" data-open={open ? 1 : 0} data-qid={it.id}>
      <div className="qrow">
        <button className="qhead" type="button" onClick={onToggle} aria-expanded={open}>
          <span className="badge">{it.tag || i + 1}</span>
          <span className="peek">
            {peek || <span className="none">빈 문제</span>}
            {it.a ? <s>정답 {it.a}</s> : null}
          </span>
        </button>
        <div className="qtools">
          <IconButton icon={ArrowUp} label="위로 옮기기" onClick={() => onMove(i, -1)} />
          <IconButton icon={ArrowDown} label="아래로 옮기기" onClick={() => onMove(i, 1)} />
          <IconButton icon={Copy} label="복제" onClick={() => onDup(i)} />
          <IconButton icon={Trash2} label="문제 삭제" className="btn xs text danger" onClick={() => onDel(i)} />
        </div>
      </div>

      {open ? (
        <div className="qbody">
          {kind === 'free' && isBlank(it) ? (
            <ExampleStrip onPick={(ex) => onPatch(i, (q) => ({ ...(q.tag !== undefined ? { tag: q.tag } : {}), ...ex.make(), id: q.id }))} />
          ) : null}
          {ZONES.map(({ z, name, sub, icon: ZIcon }) => {
            const defs = BLOCKS.filter((b) => b.zone === z);
            const here = defs.filter((b) => hasBlock(it, b.id));
            const missing = defs.filter((b) => allowed.has(b.id) && !hasBlock(it, b.id));
            return (
              <div key={z} className={'zone ' + z} onFocusCapture={() => onFocusZone(z)} onPointerDown={() => onFocusZone(z)}>
                <div className="zone-h">
                  <span className="zone-ico" aria-hidden="true">
                    <ZIcon size={16} strokeWidth={2} />
                  </span>
                  <b>{name}</b>
                  <em>{sub}</em>
                </div>
                {here.map((b) => (
                  <Shell
                    key={b.id}
                    def={b}
                    stray={stray.has(b.id)}
                    onRemove={fixed.has(b.id) ? undefined : () => onPatch(i, b.remove)}
                  >
                    {body(b.id)}
                  </Shell>
                ))}
                {z === 'answer' && here.length === 0 ? (
                  <p className="hint">정답 블록이 없으면 → 한 번에 다음 화면으로 넘어갑니다. 미션처럼 정답이 필요 없을 때 이대로 두세요.</p>
                ) : null}
                <AddBlock zone={z} options={missing} onAdd={(b) => onPatch(i, b.add)} />
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
