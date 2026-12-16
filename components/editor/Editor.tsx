'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { buildSlides, hasAnswer } from '@/lib/buildSlides';
import { cheersOf, withCheers } from '@/lib/cheers';
import { roundColor } from '@/lib/colors';
import { brandOf } from '@/lib/looks';
import { newItemId } from '@/lib/ids';
import { findSlide, type PreviewTarget } from '@/lib/previewTarget';
import type { PackKind } from '@/lib/schema';
import { LS, drop, load, save as saveLocal } from '@/lib/storage';
import type { Look, Pack, Question } from '@/lib/types';
import type { AiKind } from '@/lib/ai/kinds';
import { isVideoId } from '@/lib/youtube';

import { ArrowLeft, Pencil, Play, Plus, Share2, Undo2 } from 'lucide-react';

import { MoreMenu } from '../MoreMenu';
import { Ico, IconButton } from '../ui/IconButton';
import { saveAsTemplate } from '../saveAsTemplate';
import type { Zone } from './blocks';
import { CoverPane, RoundPane } from './Panes';
import { LookPane, type Sample } from './LookPane';
import { RoundList } from './RoundList';
import { setPath } from './paths';
import { Picker } from './Picker';
import { AiDialog } from './AiDialog';
import { shapeById, aiShapeOf, newRound, newRoundId, nextQuestion, questionFrom, type Preset } from './presets';
import { KIND_NAMES, fitToKind, lostLinks, roundKind, type RoundKind } from '@/lib/kinds';
import { AI_KINDS, type AiKind as AiShape } from '@/lib/ai/kinds';
import { Preview } from './Preview';

/** 가운데에 펼친 곳 — 표지와 앞뒤 장, 퀴즈 화면 꾸미기, 또는 라운드 번호 */
type Where = 'cover' | 'look' | number;
type SaveState = 'clean' | 'dirty' | 'saving' | 'saved' | 'error' | 'conflict';

interface Props {
  packId: string;
  title: string;
  initial: Pack;
  initialUpdatedAt: string;
  viewToken: string;
  /** 내가 주인이면 공유 설정으로 갈 수 있습니다 */
  mine: boolean;
  /** 문제집인지 템플릿인지 — 템플릿이면 공유 대신 '템플릿으로 돌아가기' 가 붙습니다 */
  kind: PackKind;
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const COVER_LABEL = { cover: '표지', finale: '마지막 장' } as const;

export function Editor({ packId, title, initial, initialUpdatedAt, viewToken, mine, kind }: Props) {
  const [pack, setPackState] = useState<Pack>(initial);
  const packRef = useRef<Pack>(initial);

  const [sel, setSel] = useState<Where>('cover');
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [state, setState] = useState<SaveState>('clean');
  const [toastMsg, setToastMsg] = useState('');
  const [picker, setPicker] = useState(false);
  const [ai, setAi] = useState<null | 'add' | 'round'>(null);

  /* 미리보기가 보여줄 장. 칸을 만질 때마다 따라갑니다 */
  const [focus, setFocus] = useState<PreviewTarget>({ type: 'cover' });
  const [reveal, setReveal] = useState(false);
  const focusOn = useCallback((t: PreviewTarget) => setFocus((prev) => (same(prev, t) ? prev : t)), []);

  const stamp = useRef(initialUpdatedAt);
  const undoStack = useRef<string[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const typingPath = useRef<string | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  /** 방금 넣은 문제 — 그리고 나면 그 자리로 화면을 옮깁니다 */
  const scrollTo = useRef<string | null>(null);
  /** 라운드를 바꾸면서 미리보기를 라운드 표지가 아닌 다른 장으로 보내고 싶을 때 */
  const pendingFocus = useRef<PreviewTarget | null>(null);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(''), 2200);
  }, []);

  /* ── 저장 ──────────────────────────────────────── */
  const save = useCallback(async () => {
    const body = JSON.stringify({ data: packRef.current, updatedAt: stamp.current });
    setState('saving');
    try {
      const res = await fetch('/api/packs/' + packId, {
        method: 'PUT',
        headers: { 'content-type': 'application/json' },
        body,
      });
      const out = (await res.json()) as { updatedAt?: string; error?: string; conflict?: boolean };
      if (res.status === 409) {
        setState('conflict');
        return;
      }
      if (!res.ok) {
        setState('error');
        toast(out.error || '저장하지 못했습니다');
        return;
      }
      if (out.updatedAt) stamp.current = out.updatedAt;
      setState('saved');
    } catch {
      setState('error');
      toast('저장하지 못했습니다 — 인터넷을 확인해 주세요');
    }
  }, [packId, toast]);

  const scheduleSave = useCallback(() => {
    setState('dirty');
    if (saveTimer.current) clearTimeout(saveTimer.current);
    // 글자를 치는 동안에는 기다렸다가, 손을 뗀 뒤 한 번만 보냅니다
    saveTimer.current = setTimeout(() => void save(), 900);
  }, [save]);

  /** 기다리는 저장이 있으면 지금 바로 보냅니다 */
  const flush = useCallback(async () => {
    if (!saveTimer.current) return;
    clearTimeout(saveTimer.current);
    saveTimer.current = null;
    await save();
  }, [save]);

  /* ── 고치기 ─────────────────────────────────────── */
  const pushUndo = useCallback(() => {
    undoStack.current.push(JSON.stringify(packRef.current));
    if (undoStack.current.length > 40) undoStack.current.shift();
    setCanUndo(true);
  }, []);

  const apply = useCallback(
    (next: Pack, snapshot = true) => {
      if (snapshot) {
        pushUndo();
        typingPath.current = null;
      }
      packRef.current = next;
      setPackState(next);
      scheduleSave();
    },
    [pushUndo, scheduleSave],
  );

  /** 글자를 칠 때. 되돌리기는 칸마다 한 번만 담습니다 */
  const typed = useCallback(
    (path: string, next: Pack) => {
      if (typingPath.current !== path) {
        pushUndo();
        typingPath.current = path;
      }
      if (typingTimer.current) clearTimeout(typingTimer.current);
      typingTimer.current = setTimeout(() => {
        typingPath.current = null;
      }, 900);
      apply(next, false);
    },
    [apply, pushUndo],
  );

  /** 표지 · 라운드 칸 — 비우면 그 칸이 없어집니다 */
  const onSet = useCallback(
    (path: string, raw: string) => typed(path, setPath(packRef.current, path, raw)),
    [typed],
  );

  /** 문제 블록 칸 — 비워도 블록은 남아 있습니다 */
  const onPut = useCallback(
    (path: string, value: unknown) => typed(path, setPath(packRef.current, path, value, true)),
    [typed],
  );

  const undo = useCallback(() => {
    const prev = undoStack.current.pop();
    setCanUndo(undoStack.current.length > 0);
    if (!prev) return;
    const next = JSON.parse(prev) as Pack;
    packRef.current = next;
    setPackState(next);
    typingPath.current = null;
    scheduleSave();
    toast('되돌렸습니다');
  }, [scheduleSave, toast]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        undo();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [undo]);

  /* 나가기 전에 저장이 안 끝났으면 붙잡습니다 */
  useEffect(() => {
    const leave = (e: BeforeUnloadEvent) => {
      if (state === 'dirty' || state === 'saving') e.preventDefault();
    };
    window.addEventListener('beforeunload', leave);
    return () => window.removeEventListener('beforeunload', leave);
  }, [state]);

  /* 왼쪽에서 고른 곳으로 미리보기도 옮깁니다 */
  useEffect(() => {
    const t = pendingFocus.current;
    pendingFocus.current = null;
    focusOn(t ?? (typeof sel === 'number' ? { type: 'round', ri: sel } : { type: 'cover' }));
    setReveal(false);
  }, [sel, focusOn]);

  /* 방금 넣은 문제로 화면을 옮기고 첫 칸에 커서를 둡니다 */
  useEffect(() => {
    const id = scrollTo.current;
    if (!id) return;
    scrollTo.current = null;
    const el = document.querySelector<HTMLElement>(`[data-qid="${id}"]`);
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el?.querySelector<HTMLElement>('.qbody input, .qbody textarea')?.focus({ preventScroll: true });
  }, [pack]);

  /* ── 라운드 ────────────────────────────────────── */
  const rounds = pack.rounds || [];
  const ri = typeof sel === 'number' ? sel : -1;

  const addRound = (p: Preset | null) => {
    const next = clone(packRef.current);
    const r = newRound(next.rounds || [], p);
    next.rounds = [...(next.rounds || []), r];
    const first = r.q?.[0];
    if (first?.id) {
      // 문제가 있는 라운드면 미리보기를 라운드 표지 대신 첫 문제로 보냅니다
      setOpen((s) => new Set(s).add(first.id!));
      scrollTo.current = first.id;
      pendingFocus.current = { type: 'q', ri: next.rounds.length - 1, qid: first.id };
    }
    apply(next);
    setPicker(false);
    setSel(next.rounds.length - 1);
  };

  /** from 번째 라운드를 to 번째 자리로 옮깁니다. 고른 라운드와 미리보기도 같이 따라갑니다 */
  const moveRoundTo = (from: number, to: number) => {
    const n = rounds.length;
    if (from === to || from < 0 || to < 0 || from >= n || to >= n) return;
    const next = clone(packRef.current);
    const [moved] = next.rounds.splice(from, 1);
    next.rounds.splice(to, 0, moved);
    apply(next);
    // 옮긴 뒤 각 라운드의 새 자리
    const after = (i: number) =>
      i === from ? to : from < to && i > from && i <= to ? i - 1 : from > to && i >= to && i < from ? i + 1 : i;
    const nf: PreviewTarget = focus.type === 'round' || focus.type === 'q' ? { ...focus, ri: after(focus.ri) } : focus;
    if (typeof sel === 'number' && after(sel) !== sel) {
      pendingFocus.current = nf;
      setSel(after(sel));
    } else {
      focusOn(nf);
    }
  };
  const moveRound = (dir: number) => ri >= 0 && moveRoundTo(ri, ri + dir);

  /** 라운드를 통째로 하나 더 — 바로 아래에 넣습니다. 점수가 섞이지 않게 이름표는 모두 새로 붙입니다 */
  const dupRound = () => {
    const src = rounds[ri];
    if (!src) return;
    const next = clone(packRef.current);
    const copy = clone(src);
    copy.id = newRoundId();
    copy.t = (src.t + ' (복사본)').slice(0, 120);
    copy.q = (copy.q || []).map((q) => ({ ...q, id: newItemId() }));
    next.rounds.splice(ri + 1, 0, copy);
    apply(next);
    setSel(ri + 1);
    toast(`'${src.t}' 라운드를 복제해 바로 아래에 넣었습니다`);
  };

  const delRound = () => {
    if (ri < 0) return;
    const r = rounds[ri];
    if (!window.confirm(`"${r.t}" 라운드를 지울까요? 문제 ${(r.q || []).length}개가 같이 사라집니다.`)) return;
    const next = clone(packRef.current);
    next.rounds = next.rounds.filter((_, i) => i !== ri);
    apply(next);
    // 라운드가 하나도 안 남으면 표지로 돌아갑니다
    const to: Where = next.rounds.length ? Math.max(0, ri - 1) : 'cover';
    setSel(to);
    focusOn(typeof to === 'number' ? { type: 'round', ri: to } : { type: 'cover' });
    toast('라운드를 지웠습니다. 되돌리기로 돌아갈 수 있습니다');
  };

  /* ── 문제 ──────────────────────────────────────── */
  const withQs = (fn: (qs: Question[]) => Question[]) => {
    if (ri < 0) return;
    const next = clone(packRef.current);
    next.rounds[ri].q = fn(next.rounds[ri].q || []);
    apply(next);
  };

  /** 새 문제를 넣고, 펼치고, 미리보기도 그 문제로 */
  const pushQ = (it: Question) => {
    withQs((qs) => [...qs, it]);
    setOpen((s) => new Set(s).add(it.id!));
    scrollTo.current = it.id!;
    focusOn({ type: 'q', ri, qid: it.id! });
    setReveal(false);
  };

  const addSame = () => rounds[ri] && pushQ(nextQuestion(rounds[ri]));
  /** '게임 한 장' 라운드에서 유형을 고르면 — 그 유형의 라운드가 되고 첫 문제가 생깁니다 */
  const addPreset = (p: Preset) => {
    if (ri < 0) return;
    const it = questionFrom(p);
    const next = clone(packRef.current);
    if (p.kind === 'song') next.rounds[ri].kind = 'song';
    else delete next.rounds[ri].kind;
    next.rounds[ri].q = [...(next.rounds[ri].q || []), it];
    apply(next);
    setOpen((s) => new Set(s).add(it.id!));
    scrollTo.current = it.id!;
    focusOn({ type: 'q', ri, qid: it.id! });
    setReveal(false);
  };

  /** 라운드 종류 바꾸기 (문제 ↔ 노래). 노래 → 문제면 노래 링크가 사라집니다(되돌리기 가능) */
  const changeKind = (k: RoundKind) => {
    const r = rounds[ri];
    if (!r) return;
    const qs = r.q || [];
    const lost = k === 'free' ? lostLinks(qs) : 0;
    if (lost && !window.confirm(`문제 라운드로 바꾸면 노래 링크 ${lost}개가 사라집니다.\n바꾼 뒤에도 되돌리기로 돌아갈 수 있습니다. 바꿀까요?`)) return;
    const next = clone(packRef.current);
    if (k === 'song') next.rounds[ri].kind = 'song';
    else delete next.rounds[ri].kind;
    next.rounds[ri].q = qs.map((q) => ({ ...fitToKind(q, k), id: q.id }));
    apply(next);
    toast(`${KIND_NAMES[k]} 라운드로 바꿨습니다`);
  };

  /* ── AI 로 만들기 ───────────────────────────────── */
  const curKind = rounds[ri] ? roundKind(rounds[ri]) : null;
  /** AI 로 더할 때 고를 수 있는 모양 — 노래 라운드는 노래만, 문제 라운드는 노래 빼고 */
  const aiChoices: AiShape[] = curKind === 'song' ? ['song'] : AI_KINDS.filter((k) => k !== 'song');
  const aiKind: AiShape = curKind === 'song' ? 'song' : (aiShapeOf(rounds[ri]?.q?.at(-1)) ?? 'text');
  /** 문제집에 이미 있는 정답 — AI 가 겹치게 만들지 않게 */
  const allAnswers = () =>
    (packRef.current.rounds || []).flatMap((r) => (r.q || []).map((q) => q.a || '').filter(Boolean));

  const takeAi = (kind: AiKind, items: Partial<Question>[], made?: { t: string; how: string }) => {
    if (ai === 'add') {
      // 마지막 문제 모양(안내 한 줄처럼 늘 같은 블록)을 깔고 AI 값을 덮어씁니다
      const list = items.map((it) => ({ ...nextQuestion(rounds[ri]), ...it }));
      withQs((old) => [...old, ...list]);
      setOpen((s) => new Set(s).add(list[0].id!));
      scrollTo.current = list[0].id!;
      focusOn({ type: 'q', ri, qid: list[0].id! });
      toast(`AI가 만든 문제 ${list.length}개를 넣었습니다`);
    } else {
      const p = shapeById(kind)!;
      const next = clone(packRef.current);
      const r = newRound(next.rounds || [], p);
      if (made) {
        r.t = made.t;
        r.how = made.how;
      }
      r.q = items.map((it) => ({ ...questionFrom(p), ...it }));
      next.rounds = [...(next.rounds || []), r];
      const first = r.q[0];
      setOpen((s) => new Set(s).add(first.id!));
      scrollTo.current = first.id!;
      pendingFocus.current = { type: 'q', ri: next.rounds.length - 1, qid: first.id! };
      apply(next);
      setSel(next.rounds.length - 1);
      toast(`'${r.t}' 라운드를 만들었습니다`);
    }
    setAi(null);
  };

  const patchQ = (i: number, fn: (it: Question) => Question) =>
    withQs((qs) => qs.map((it, k) => (k === i ? fn(it) : it)));
  const moveQ = (i: number, dir: number) =>
    withQs((qs) => {
      const to = i + dir;
      if (to < 0 || to >= qs.length) return qs;
      const list = [...qs];
      [list[i], list[to]] = [list[to], list[i]];
      return list;
    });
  /** 문제를 하나 더 — 바로 아래에 넣고, 펼치고, 미리보기도 그 문제로 */
  const dupQ = (i: number) => {
    const src = rounds[ri]?.q?.[i];
    if (!src) return;
    const copy: Question = { ...clone(src), id: newItemId() };
    withQs((qs) => [...qs.slice(0, i + 1), copy, ...qs.slice(i + 1)]);
    setOpen((s) => new Set(s).add(copy.id!));
    scrollTo.current = copy.id!;
    focusOn({ type: 'q', ri, qid: copy.id! });
    setReveal(false);
    toast(`Q${i + 1} 문제를 복제해 바로 아래(Q${i + 2})에 넣었습니다`);
  };
  const delQ = (i: number) => {
    const it = rounds[ri]?.q?.[i];
    if (!it) return;
    if (!window.confirm(`Q${i + 1} 문제를 지울까요?`)) return;
    withQs((qs) => qs.filter((_, k) => k !== i));
    if (focus.type === 'q' && focus.qid === it.id) focusOn({ type: 'round', ri });
  };

  const toggleQ = (id: string) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const onFocusQ = useCallback(
    (qid: string, zone: Zone) => {
      if (ri < 0) return;
      focusOn({ type: 'q', ri, qid });
      setReveal(zone === 'answer');
    },
    [ri, focusOn],
  );

  /* ── 앞뒤 장 ───────────────────────────────────── */
  /** 표지 다음 장 한 장 더 — 새 장의 '큰 글씨' 칸에 바로 적을 수 있게 합니다 */
  const addCheer = () => {
    const next = withCheers(clone(packRef.current));
    next.cheers = [...cheersOf(next), {}];
    const i = next.cheers.length - 1;
    apply(next);
    focusOn({ type: 'cheer', i });
    setTimeout(() => document.querySelector<HTMLInputElement>(`[data-cheer="${i}"] input`)?.focus(), 0);
  };
  const delCheer = (i: number) => {
    const next = withCheers(clone(packRef.current));
    next.cheers = cheersOf(next).filter((_, k) => k !== i);
    if (!next.cheers.length) delete next.cheers;
    apply(next);
    focusOn({ type: 'cover' });
    toast('표지 다음 장을 뺐습니다. 되돌리기로 돌아갈 수 있습니다');
  };
  const addCard = () => {
    const next = clone(packRef.current);
    next.finale ??= {};
    next.finale.cards = [...(next.finale.cards || []), { face: '🎲', name: '', desc: '' }];
    apply(next);
  };
  const delCard = (i: number) => {
    const next = clone(packRef.current);
    next.finale!.cards = (next.finale?.cards || []).filter((_, k) => k !== i);
    apply(next);
  };

  /* ── 꾸미기 ────────────────────────────────────── */
  /** 꾸미기 값 바꾸기. 비운 값은 빼고, 다 비면 look 째로 뺍니다.
      typing — 색 고르는 칸을 끄는 동안처럼 잇달아 바뀔 때는 되돌리기에 한 번만 담습니다 */
  const setLook = (patch: Partial<Look>, typing?: string) => {
    const next = clone(packRef.current);
    const look: Look = { ...(next.look || {}), ...patch };
    for (const k of Object.keys(look) as (keyof Look)[]) {
      if (look[k] === undefined || look[k] === '' || look[k] === false) delete look[k];
    }
    if (Object.keys(look).length) next.look = look;
    else delete next.look;
    if (typing) typed(typing, next);
    else apply(next);
  };

  /** 꾸미기 화면에서 미리보기로 볼 장 */
  const firstQ = (withAnswer: boolean) => {
    for (let i = 0; i < rounds.length; i++) {
      const q = (rounds[i].q || []).find((x) => x.id && (!withAnswer || x.a));
      if (q) return { ri: i, qid: q.id! };
    }
    return null;
  };
  const hasQ = !!firstQ(false);
  const sample: Sample | null =
    focus.type === 'cover' || focus.type === 'finale'
      ? focus.type
      : focus.type === 'round'
        ? 'round'
        : focus.type === 'q'
          ? reveal
            ? 'answer'
            : 'q'
          : null;
  const showSample = (k: Sample) => {
    if (k === 'cover' || k === 'finale') {
      focusOn({ type: k });
      setReveal(false);
    } else if (k === 'round') {
      if (rounds.length) focusOn({ type: 'round', ri: 0 });
      setReveal(false);
    } else {
      const at = (k === 'answer' && firstQ(true)) || firstQ(false);
      if (!at) return;
      focusOn({ type: 'q', ...at });
      setReveal(k === 'answer');
    }
  };

  /* ── 주고받기 ──────────────────────────────────── */
  const exportPack = () => {
    const blob = new Blob([JSON.stringify(packRef.current, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (packRef.current.title || '문제집') + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };

  const importPack = (file: File) => {
    const fr = new FileReader();
    fr.onload = () => {
      try {
        const got = JSON.parse(String(fr.result)) as Pack;
        if (!got || !Array.isArray(got.rounds)) throw new Error('모양이 다릅니다');
        if (!window.confirm('지금 문제집을 이 파일로 바꿀까요? 되돌리기(Ctrl+Z)로 한 번은 되돌릴 수 있습니다.')) return;
        // 이름표가 없는 문제에는 새로 붙여 줍니다
        got.rounds.forEach((r, i) => {
          r.id ??= 'r' + (i + 1);
          (r.q || []).forEach((it) => {
            it.id ??= newItemId();
          });
        });
        apply(withCheers(got));
        setSel('cover');
        toast('불러왔습니다');
      } catch {
        toast('이 파일은 문제집이 아닌 것 같습니다');
      }
    };
    fr.readAsText(file);
  };

  /* ── 예전에 진행 중 🔗 로 바꿔 둔 노래 링크 ─────────
     이제 링크는 문제집에만 둡니다. 이 브라우저에 남은 것이 있으면 옮겨 넣을지 묻습니다 */
  const [oldLinks, setOldLinks] = useState<{ id: string; yt: string }[]>([]);
  useEffect(() => {
    const over = load<Record<string, string>>(LS.yt, {});
    const found: { id: string; yt: string }[] = [];
    for (const r of packRef.current.rounds || [])
      for (const q of r.q || [])
        if (q.id && q.yt !== undefined && isVideoId(over[q.id]) && over[q.id] !== q.yt) found.push({ id: q.id, yt: over[q.id] });
    setOldLinks(found);
  }, []);
  const forgetOldLinks = () => {
    const over = load<Record<string, string>>(LS.yt, {});
    for (const x of oldLinks) delete over[x.id];
    if (Object.keys(over).length) saveLocal(LS.yt, over);
    else drop(LS.yt);
    setOldLinks([]);
  };
  const takeOldLinks = () => {
    const map = new Map(oldLinks.map((x) => [x.id, x.yt]));
    const next = clone(packRef.current);
    for (const r of next.rounds || [])
      for (const q of r.q || [])
        if (q.id && map.has(q.id)) {
          q.yt = map.get(q.id)!;
          delete q.ys;
        }
    apply(next);
    toast(`노래 링크 ${map.size}개를 문제집에 넣었습니다`);
    forgetOldLinks();
  };

  const wipeLocal = () => {
    if (!window.confirm('이 브라우저에 저장된 팀 이름과 점수를 지울까요? 문제는 그대로입니다.')) return;
    drop(LS.teams);
    drop(LS.scores);
    drop(LS.yt);
    toast('점수와 팀 이름을 지웠습니다');
  };

  const [savingTpl, setSavingTpl] = useState(false);
  const toTemplate = async () => {
    setSavingTpl(true);
    await flush(); // 지금 화면의 내용이 템플릿에 들어가도록 먼저 저장합니다
    const out = await saveAsTemplate(packId, packRef.current.title || title);
    setSavingTpl(false);
    if (out.error) toast(out.error);
    if (out.id) toast('템플릿으로 저장했습니다 — 처음 화면의 템플릿 목록에 있습니다');
  };

  /* ── 미리보기 ──────────────────────────────────── */
  const built = useMemo(() => buildSlides(pack), [pack]);
  const at = findSlide(built, focus);
  const atSlide = at >= 0 ? built.slides[at] : undefined;
  const canReveal = hasAnswer(atSlide);
  const noRevealHint = (() => {
    if (atSlide?.type !== 'q') return '정답 상자가 없는 장입니다';
    const it = atSlide.item;
    // 정답 블록은 있는데 아직 비어 있으면, 적는 순간 정답 화면이 생깁니다
    if (it.a !== undefined || it.note !== undefined || it.list !== undefined || it.full !== undefined) {
      return '정답을 적으면 정답 공개 화면도 볼 수 있습니다';
    }
    return '정답 없이 → 한 번에 넘어가는 장입니다';
  })();
  const pvLabel = (() => {
    if (focus.type === 'round') return `${focus.ri + 1}라운드 표지`;
    if (focus.type === 'cheer') return `표지 다음 장 ${focus.i + 1}`;
    if (focus.type === 'q') {
      const qi = (rounds[focus.ri]?.q || []).findIndex((q) => q.id === focus.qid);
      return [`${focus.ri + 1}라운드`, `Q${qi + 1}`];
    }
    return COVER_LABEL[focus.type];
  })();
  const playHref = at < 0 ? null : '/play/' + viewToken + (at > 0 ? '#' + at : '');

  /* ── 화면 ──────────────────────────────────────── */
  const label: Record<SaveState, string> = {
    clean: '자동 저장',
    dirty: '고치는 중',
    saving: '저장하는 중',
    saved: '저장됨',
    error: '저장하지 못함',
    conflict: '다른 사람이 방금 고침',
  };
  const nq = (rounds[ri]?.q || []).length;
  const where = sel === 'cover' ? '표지와 앞뒤 장' : sel === 'look' ? '퀴즈 화면 꾸미기' : `${ri + 1}라운드`;
  const whereCount = typeof sel !== 'number' ? '' : nq ? `문제 ${nq}개` : '게임 한 장';
  const brand = brandOf(pack);
  const isTpl = kind === 'template';
  
  return (
    <div className="ed">
      <header className="top">
        <a
          className="btn sm text icon"
          href={isTpl ? '/templates/' + packId : '/'}
          aria-label={isTpl ? '템플릿으로 돌아가기' : '처음으로'}
          data-tip={isTpl ? '템플릿으로 돌아가기' : '처음으로'}
        >
          <Ico icon={ArrowLeft} />
        </a>
        <div className="ttl">
          {/* 문제집 이름 — 언제든 눌러서 바로 고칩니다. 다른 칸처럼 저절로 저장됩니다 */}
          <label className="title-edit" data-tip="눌러서 이름 바꾸기">
            {isTpl ? <span className="badge primary">템플릿</span> : null}
            <input
              type="text"
              value={pack.title ?? ''}
              placeholder={title || '문제집 이름'}
              aria-label="문제집 이름"
              maxLength={80}
              size={Math.max(4, Math.min(40, (pack.title || title || '').length + 1))}
              onChange={(e) => onSet('title', e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === 'Escape') e.currentTarget.blur();
              }}
            />
            <Pencil size={16} strokeWidth={1.75} aria-hidden="true" />
          </label>
          <small>
            <span className="where">{where}</span>
            {whereCount ? <span className="badge">{whereCount}</span> : null}
            <span className={'save ' + state} role="status">
              <i aria-hidden="true" />
              {label[state]}
            </span>
          </small>
        </div>
        <IconButton className="btn sm text" icon={Undo2} label="되돌리기 (Ctrl+Z)" onClick={undo} disabled={!canUndo} />
        <MoreMenu quiet>
            {!isTpl ? (
              <button type="button" onClick={toTemplate} disabled={savingTpl}>
                {savingTpl ? '템플릿으로 저장하는 중…' : '템플릿으로 저장'}
              </button>
            ) : null}
            <button type="button" onClick={exportPack}>
              파일로 내보내기 (.json)
            </button>
            <button type="button" onClick={() => fileRef.current?.click()}>
              파일에서 불러오기
            </button>
            <hr />
            <button type="button" className="danger" onClick={wipeLocal}>
              이 브라우저의 점수와 팀 이름 지우기
            </button>
        </MoreMenu>
        {!isTpl && mine ? (
          <a className="btn sm text icon" href={'/share/' + packId} aria-label="같이 고칠 사람 초대" data-tip="같이 고칠 사람 초대">
            <Ico icon={Share2} />
          </a>
        ) : null}
        <a className="btn sm primary with-icon" href={'/play/' + viewToken} target="_blank" rel="noopener">
          <Ico icon={Play} />
          퀴즈 열기
        </a>
      </header>

      {oldLinks.length ? (
        <p className="conflict info">
          진행하면서 이 브라우저에서 바꿔 둔 노래 링크가 {oldLinks.length}개 있습니다. 이제 링크는 문제집에 저장하니 옮겨 넣을까요?{' '}
          <button className="btn xs primary" type="button" onClick={takeOldLinks}>
            옮겨 넣기
          </button>{' '}
          <button className="btn xs text" type="button" onClick={forgetOldLinks}>
            버리기
          </button>
        </p>
      ) : null}
      {state === 'conflict' ? (
        <p className="conflict warn">
          다른 사람이 방금 이 {isTpl ? '템플릿' : '문제집'}을 고쳤습니다. 덮어쓰지 않으려고 저장을 멈췄습니다.{' '}
          <button className="btn xs" type="button" onClick={() => window.location.reload()}>
            새로고침
          </button>{' '}
          해서 최신 내용을 받아 주세요. 지금 화면의 내용은 <b>더 보기 → 파일로 내보내기</b>로 먼저 챙겨 둘 수 있습니다.
        </p>
      ) : null}

      <main>
        <aside>
          <h2>전체</h2>
          <div className="rlist">
            <button
              className={'ritem' + (sel === 'cover' ? ' on' : '')}
              style={{ ['--dot' as string]: brand }}
              type="button"
              onClick={() => setSel('cover')}
              aria-current={sel === 'cover' ? 'true' : undefined}
            >
              <i aria-hidden="true">{pack.face || '★'}</i>
              <b>표지와 앞뒤 장</b>
            </button>
            <button
              className={'ritem' + (sel === 'look' ? ' on' : '')}
              style={{ ['--dot' as string]: brand }}
              type="button"
              onClick={() => setSel('look')}
              aria-current={sel === 'look' ? 'true' : undefined}
            >
              <i aria-hidden="true">🎨</i>
              <b>퀴즈 화면 꾸미기</b>
            </button>
          </div>
          <h2>라운드</h2>
          {rounds.length ? (
            <RoundList rounds={rounds} sel={ri} onSelect={(i) => setSel(i)} onMove={moveRoundTo} />
          ) : (
            <p className="rempty">아직 라운드가 없습니다. 아래 단추로 첫 라운드를 넣어 보세요.</p>
          )}
          <IconButton className="btn sm secondary add-round" icon={Plus} label="라운드 추가" onClick={() => setPicker(true)}>
            라운드 추가
          </IconButton>
        </aside>

        <section className="pane" style={{ ['--rc' as string]: ri >= 0 && rounds[ri] ? roundColor(rounds[ri].c) : brand }}>
          {sel === 'look' ? (
            <LookPane
              pack={pack}
              onLook={setLook}
              sample={sample}
              onSample={showSample}
              hasRound={rounds.length > 0}
              hasQ={hasQ}
            />
          ) : sel === 'cover' ? (
            <CoverPane
              pack={pack}
              onSet={onSet}
              onFocusTarget={focusOn}
              focus={focus}
              onAddCheer={addCheer}
              onDelCheer={delCheer}
              onAddCard={addCard}
              onDelCard={delCard}
            />
          ) : (
            <RoundPane
              pack={pack}
              ri={ri}
              onSet={onSet}
              onFocusTarget={focusOn}
              focus={focus}
              open={open}
              onToggleQ={toggleQ}
              onPut={onPut}
              onPatchQ={patchQ}
              onMoveQ={moveQ}
              onDupQ={dupQ}
              onDelQ={delQ}
              onAddSame={addSame}
              onAddPreset={addPreset}
              onChangeKind={changeKind}
              onAddAi={curKind ? () => setAi('add') : undefined}
              onMoveRound={moveRound}
              onDupRound={dupRound}
              onDelRound={delRound}
              onFocusQ={onFocusQ}
            />
          )}
        </section>

        <div className="pvcol">
          <Preview
            pack={pack}
            target={focus}
            reveal={canReveal && reveal}
            canReveal={canReveal}
            noRevealHint={noRevealHint}
            label={pvLabel}
            onReveal={setReveal}
            playHref={playHref}
          />
        </div>
      </main>

      {picker ? (
        <Picker
          onPick={addRound}
          onClose={() => setPicker(false)}
          onAi={() => {
            setPicker(false);
            setAi('round');
          }}
        />
      ) : null}
      {ai ? (
        <AiDialog
          mode={ai}
          kind={ai === 'add' ? aiKind : undefined}
          choices={ai === 'add' ? aiChoices : undefined}
          round={ai === 'add' && rounds[ri] ? { t: rounds[ri].t, how: rounds[ri].how } : undefined}
          avoid={allAnswers()}
          onDone={takeAi}
          onClose={() => setAi(null)}
        />
      ) : null}

      <input
        ref={fileRef}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) importPack(f);
          e.target.value = '';
        }}
      />
      <div role="status" className={'toast' + (toastMsg ? ' on' : '')}>
        {toastMsg}
      </div>
    </div>
  );
}
