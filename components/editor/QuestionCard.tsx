'use client';

import { ArrowDown, ArrowUp, Check, CircleCheckBig, Copy, Eye, Plus, Trash2, type LucideIcon } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';

import { FIXED, allowedBlocks, hasBlock, strayBlocks, type RoundKind } from '@/lib/kinds';
import type { Glyph, Question } from '@/lib/types';
import { IconButton } from '../ui/IconButton';
import { BLOCKS, type BlockDef, type BlockId, type QTitle, type Zone } from './blocks';
import { Area, Text } from './Field';
import { PairsInput, StringsInput } from './ListInput';
import { SongField } from './SongField';

/* 문제 카드 — 블록을 쌓아 문제를 만듭니다 (설문 만들기 도구처럼).
   '문제 화면' 과 '정답 공개' 두 칸에 블록을 넣고 뺍니다.
   블록 순서는 퀴즈 화면에 그려지는 순서로 정해져 있어 옮기지 않습니다. */

type Look = 'text' | Glyph;
/** '문제' 블록의 모양 — 글이면 문장(q), 나머지는 화면 가운데 큰 글자(k, g) */
const LOOKS: { v: Look; n: string; ph: string }[] = [
  { v: 'text', n: '글', ph: '예: 수도가 시드니가 아닌 나라는?' },
  { v: 'cho', n: '초성', ph: '예: ㄱㅂㅈ' },
  { v: 'emoji', n: '이모티콘', ph: '예: 🐧🎬' },
  { v: 'sym', n: '기호', ph: '예: dB' },
];

const lookOf = (it: Question): Look => it.k ?? (it.g !== undefined ? 'cho' : 'text');

/** 모양 바꾸기. 글로 바꿀 때 큰 글자만 적혀 있으면 그 글을 문장으로 옮깁니다 */
function toLook(it: Question, v: Look): Question {
  const n = { ...it };
  if (v === 'text') {
    if (n.g && !n.q) n.q = n.g;
    delete n.k;
    delete n.g;
    delete n.size;
    if (n.q === undefined) n.q = '';
    return n;
  }
  if (n.g === undefined) n.g = '';
  n.k = v;
  if (!n.q) delete n.q; // 그림 글자 아래 문장은 적을 때만 생깁니다
  return n;
}

/* 보기에서 고른 정답 — 정답 칸(a)에 보기 글을 ", " 로 이어 적습니다 */
const splitAnswer = (a: string | undefined) => (a ?? '').split(/\s*,\s*/).filter(Boolean);
function joinAnswer(picked: string[], opts: string[]): string {
  const inOpts = opts.filter((o) => o && picked.includes(o));
  const extra = picked.filter((x) => !opts.includes(x)); // 보기에 없는 예전 정답은 몰래 지우지 않습니다
  return [...new Set([...inOpts, ...extra])].join(', ');
}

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
  /** 지금 미리보기에 이 문제가 보이는지 */
  pv?: boolean;
  /** 접혀 있을 때 머리에 보이는 제목 (blocks.ts titlesOf) */
  title: QTitle;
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

/** 보기를 고치거나 뺐을 때 정답을 맞춥니다. 바뀔 것이 없으면 undefined.
    고친 보기가 정답이었으면 정답 글도 바꾸고, 뺀 보기는 정답에서도 뺍니다 */
function syncAnswer(before: string[], after: string[], a?: string): string | undefined {
  const picked = splitAnswer(a);
  if (!picked.length) return undefined;
  let next = [...picked];
  if (before.length === after.length) {
    before.forEach((o, k) => {
      if (o && o !== after[k] && next.includes(o)) next = next.map((x) => (x === o ? after[k] : x)).filter(Boolean);
    });
  } else {
    next = next.filter((x) => after.includes(x) || !before.includes(x));
  }
  const out = joinAnswer(next, after);
  return out === (a ?? '') ? undefined : out;
}

export function QuestionCard(props: Props) {
  const { it, kind, i, ri, open, pv, title, onToggle, onPut, onPatch, onMove, onDup, onDel, onFocusZone } = props;
  const allowed = allowedBlocks(kind);
  const fixed = new Set<BlockId>(FIXED[kind]);
  const stray = new Set(strayBlocks(kind, it));
  const p = `rounds.${ri}.q.${i}.`;
  const said = [title.main, title.sub ? (title.isAnswer ? '정답 ' : '') + title.sub : ''].filter(Boolean).join(', ');

  const body = (id: BlockId): ReactNode => {
    switch (id) {
      case 'tag':
        return <Text path={p + 'tag'} value={it.tag ?? ''} onSet={onPut} placeholder="예: 보너스" />;
      case 'main': {
        const look = lookOf(it);
        const spec = LOOKS.find((x) => x.v === look)!;
        return (
          <>
            <div className="seg look-seg" role="radiogroup" aria-label="문제 모양">
              {LOOKS.map((x) => (
                <button
                  key={x.v}
                  type="button"
                  role="radio"
                  aria-checked={look === x.v}
                  className={look === x.v ? 'on' : undefined}
                  onClick={() => look !== x.v && onPatch(i, (q) => toLook(q, x.v))}
                >
                  {x.n}
                </button>
              ))}
            </div>
            {look === 'text' ? (
              <Area path={p + 'q'} value={it.q ?? ''} onSet={onPut} rows={2} placeholder={spec.ph} />
            ) : (
              <>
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
                <Text path={p + 'q'} value={it.q ?? ''} onSet={onPut} placeholder="아래에 붙일 문장 (없어도 됩니다)" />
              </>
            )}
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
      case 's':
        return <Text path={p + 's'} value={it.s ?? ''} onSet={onPut} placeholder="예: 먼저 손 드는 팀이 답합니다" />;
      case 'opts':
        return (
          <StringsInput
            value={it.opts ?? []}
            addLabel="보기 추가"
            placeholder={(n) => `보기 ${n + 1}`}
            onType={(v) => {
              const a = syncAnswer(it.opts ?? [], v, it.a);
              onPut(p + 'opts', v);
              if (a !== undefined) onPut(p + 'a', a);
            }}
            onShape={(v) =>
              onPatch(i, (q) => {
                const a = syncAnswer(q.opts ?? [], v, q.a);
                return { ...q, opts: v, ...(a !== undefined ? { a } : {}) };
              })
            }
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
      case 'a': {
        const opts = (it.opts ?? []).filter(Boolean);
        if (!opts.length) return <Area path={p + 'a'} value={it.a ?? ''} onSet={onPut} rows={1} />;
        const picked = splitAnswer(it.a);
        const extra = picked.filter((x) => !opts.includes(x));
        return (
          <>
            <p className="pick-h">보기에서 고르세요. 여러 개 고를 수 있습니다</p>
            <div className="pick" role="group" aria-label="정답 고르기">
              {opts.map((o, k) => {
                const on = picked.includes(o);
                return (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={on}
                    className={'pick-o' + (on ? ' on' : '')}
                    onClick={() =>
                      onPatch(i, (q) => {
                        const cur = splitAnswer(q.a);
                        const next = cur.includes(o) ? cur.filter((x) => x !== o) : [...cur, o];
                        return { ...q, a: joinAnswer(next, q.opts ?? []) };
                      })
                    }
                  >
                    <span className="box" aria-hidden="true">
                      {on ? <Check size={14} strokeWidth={3} /> : null}
                    </span>
                    {o}
                  </button>
                );
              })}
            </div>
            {extra.length ? (
              <p className="hint pick-extra">
                보기에 없는 정답: <b>{extra.join(', ')}</b>
                <button
                  type="button"
                  className="btn xs text"
                  onClick={() => onPatch(i, (q) => ({ ...q, a: joinAnswer(splitAnswer(q.a).filter((x) => opts.includes(x)), q.opts ?? []) }))}
                >
                  지우기
                </button>
              </p>
            ) : null}
          </>
        );
      }
      case 'note':
        return <Area path={p + 'note'} value={it.note ?? ''} onSet={onPut} rows={2} />;
    }
  };

  return (
    <div className="qcard" data-open={open ? 1 : 0} data-qid={it.id} data-pv={pv ? '' : undefined}>
      <div className="qrow">
        {/* 접혀 있으면 번호 뒤에 문제 글을 한 줄로 보여 줍니다(길면 … 로 줄이고, 마우스를 올리면 전부).
            펼치면 바로 아래 '문제' 칸에 같은 글이 있으므로 번호(Q1, Q2)만 둡니다 */}
        <button
          className="qhead"
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-label={[`Q${i + 1}`, it.tag, said].filter(Boolean).join(' ')}
        >
          <span className="qn">Q{i + 1}</span>
          {it.tag ? <span className="badge point">{it.tag}</span> : null}
          {!open ? (
            <span className="qtitle" title={said || undefined} aria-hidden="true">
              {title.main ? <span className="qt">{title.main}</span> : <span className="qt empty">아직 비어 있습니다</span>}
              {title.sub ? <span className="qa">{title.isAnswer ? '→ ' + title.sub : title.sub}</span> : null}
            </span>
          ) : null}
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
