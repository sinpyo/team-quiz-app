'use client';

import { vars } from '@/lib/css';
import type { NumberedRound } from '@/lib/buildSlides';
import type { Cheer, Pack, Question, Team } from '@/lib/types';
import { thumbUrl } from '@/lib/youtube';

/* ── 표지 ─────────────────────────────────────────── */

export function CoverBody({ pack, canEdit }: { pack: Pack; canEdit: boolean }) {
  return (
    <div className="cover">
      {pack.face ? <div className="taegeuk">{pack.face}</div> : null}
      {pack.kicker ? <span className="kicker">{pack.kicker}</span> : null}
      <h1>{pack.title || '퀴즈'}</h1>
      {pack.lede ? <p className="lede">{pack.lede}</p> : null}
      {/* 꾸미기에서 끌 수 있습니다 — 모두가 보는 화면에서 진행자용 안내를 감추고 싶을 때 */}
      {/* 키보드 안내는 컴퓨터에서, 손가락 안내는 휴대폰 · 태블릿에서만 보입니다 (globals.css '손가락으로 넘기기') */}
      {pack.look?.hideKeys ? null : (
        <div className="keys k-desk">
          <span>
            <kbd>→</kbd> 정답 공개 / 다음
          </span>
          <span>
            <kbd>←</kbd> 이전
          </span>
          <span>
            <kbd>[</kbd> <kbd>]</kbd> 라운드 건너뛰기
          </span>
          <span>
            <kbd>P</kbd> 노래 재생 / 멈춤
          </span>
          <span>
            <kbd>F</kbd> 전체화면
          </span>
          <span>
            <kbd>M</kbd> 라운드 이동
          </span>
          {/* 고칠 수 있는 사람에게만 알려줍니다 */}
          {canEdit ? (
            <span>
              <kbd>E</kbd> 문제 고치기
            </span>
          ) : null}
        </div>
      )}
      {pack.look?.hideKeys ? null : (
        <div className="keys k-touch">
          <span>화면을 누르면 정답 공개 / 다음</span>
          <span>왼쪽 끝을 누르면 이전</span>
          <span>옆으로 밀어도 넘어갑니다</span>
          <span>메뉴에서 라운드 이동</span>
        </div>
      )}
    </div>
  );
}

/* ── 표지 다음 장 ─────────────────────────────────── */

/** hint — 고치기 화면의 미리보기에서만 켭니다. 아직 아무것도 안 적은 장에 흐린 안내를 띄웁니다 */
export function CheerBody({ c, hint }: { c: Cheer; hint?: boolean }) {
  if (hint && !c.kicker && !c.head && !c.foot) {
    return (
      <div className="cheer empty">
        <h2 className="ph">큰 글씨를 적으면 여기에 나옵니다</h2>
      </div>
    );
  }
  return (
    <div className="cheer">
      {c.kicker ? <span className="kicker">{c.kicker}</span> : null}
      {c.head ? <h2>{c.head}</h2> : null}
      {/* 설명 — 적은 줄바꿈 그대로 */}
      {c.foot ? <p className="desc">{c.foot}</p> : null}
    </div>
  );
}

/* ── 목차 ─────────────────────────────────────────── */

export function TocBody({
  rounds,
  roundStart,
  onGo,
}: {
  rounds: NumberedRound[];
  roundStart: Record<number, number>;
  onGo: (i: number) => void;
}) {
  return (
    <div className="toc">
      <div className="toc-head">
        <h2>오늘의 순서</h2>
      </div>
      {rounds.length ? null : <p className="toc-empty">아직 라운드가 없습니다. 문제 고치기에서 라운드를 넣으면 여기에 차례로 나옵니다.</p>}
      <ol>
        {rounds.map((r) => (
          <li key={r.n}>
            <button type="button" style={vars({ '--jc': r.c })} onClick={() => onGo(roundStart[r.n])}>
              <i>{r.n}</i>
              <b>{r.t}</b>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}

/* ── 팀 이름 정하기 ───────────────────────────────── */

export function TeamsBody({
  teams,
  onRename,
  onDelete,
  onAdd,
}: {
  teams: Team[];
  onRename: (id: string, name: string) => void;
  onDelete: (id: string) => void;
  onAdd: () => void;
}) {
  return (
    <div className="teams">
      <h2>팀 이름 정하기</h2>
      <p className="lede">여기서 정한 이름이 아래 점수판에 그대로 나옵니다. 게임 중에도 추가할 수 있어요</p>
      <div className="fields">
        {teams.map((t, i) => (
          <div className="row" key={t.id}>
            <i>{i + 1}</i>
            <input
              type="text"
              value={t.name}
              maxLength={14}
              placeholder="팀 이름"
              onChange={(e) => onRename(t.id, e.target.value)}
            />
            <button type="button" aria-label="삭제" onClick={() => onDelete(t.id)}>
              ✕
            </button>
          </div>
        ))}
      </div>
      <button className="btn-add" type="button" onClick={onAdd}>
        + 팀 추가
      </button>
    </div>
  );
}

/* ── 라운드 표지 ──────────────────────────────────── */

export function RoundBody({ r }: { r: NumberedRound }) {
  return (
    <div className="rcard">
      <span className="rnum">
        {r.n}
        <small>라운드</small>
      </span>
      {r.tag ? <span className="kicker">{r.tag}</span> : null}
      <h2>{r.t}</h2>
      {r.how ? <p className="how">{r.how}</p> : null}
      {r.pen ? (
        <span className="pen">
          <b>벌칙</b> {r.pen}
        </span>
      ) : null}
    </div>
  );
}

/* ── 문제 ─────────────────────────────────────────── */

// 이모티콘은 두 글자처럼 보여도 실제로는 한 덩어리라 이렇게 세야 합니다
function glyphCount(str: string): number {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const seg = new Intl.Segmenter('ko', { granularity: 'grapheme' });
    return [...seg.segment(str)].length;
  }
  return [...str].length;
}

// 초성이나 이모티콘이 길면 화면 밖으로 나가지 않게 글자 크기를 낮춥니다
function glyphSize(it: Question): string {
  const g = it.g || '';
  // 점 세 개짜리 기호처럼 글자는 하나인데 작게 보이는 것은 따로 키웁니다
  if (it.size) return ' ' + it.size;
  if (it.k === 'cho') {
    const n = g.replace(/\s/g, '').length;
    return n > 10 ? ' sm' : n > 5 ? ' md' : '';
  }
  if (it.k === 'emoji') {
    const n = glyphCount(g);
    return n > 4 ? ' sm' : n > 2 ? ' md' : '';
  }
  if (it.k === 'sym') {
    const n = g.replace(/\s/g, '').length;
    return n > 8 ? ' sm' : n > 4 ? ' md' : '';
  }
  return '';
}

export function QuestionBody({ item: raw, i }: { item: Question; i: number }) {
  // 노래 문제에 큰 글자가 없으면 🎵 를 대신 띄웁니다 (예전 문제집처럼 🎵 를 직접 넣어 둔 것도 그대로)
  const item: Question = raw.yt !== undefined && !raw.g ? { ...raw, k: 'emoji', g: '🎵' } : raw;
  const size = glyphSize(item);
  // 앨범 사진이 따로 없는 노래는 유튜브 표지를 대신 씁니다 (새 노래를 넣어도 사진이 붙습니다)
  const artSrc = item.art || (item.yt && !item.artText ? thumbUrl(item.yt) : '');
  const hasArt = !!(artSrc || item.artText);

  return (
    <div className="stage">
      {/* 문제 번호는 화면 가운데 위쪽 — 보너스 문제는 번호 대신 이름이 뜹니다 */}
      {item.tag ? (
        <div className="qno tag">{item.tag}</div>
      ) : (
        <div className="qno">
          <em>문제</em>
          <b>{i}</b>
        </div>
      )}
      {item.g ? <div className={`glyph ${item.k ?? ''}${size}${hasArt ? ' note' : ''}`}>{item.g}</div> : null}
      {artSrc ? (
        <figure className="art">
          {/* 유튜브 표지는 바깥 주소라 next/image 를 쓰지 않습니다 */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={artSrc} alt="앨범 사진" />
        </figure>
      ) : item.artText ? (
        <figure className="art none">
          <em>앨범</em>
          <span>{item.artText}</span>
        </figure>
      ) : null}
      {item.q ? <p className={'qtext' + (item.q.length > 45 ? ' long' : '')}>{item.q}</p> : null}
      {item.s ? <p className="qsub">{item.s}</p> : null}
      {item.opts ? (
        <div className="opts">
          {item.opts.map((o, k) => (
            <span key={k}>{o}</span>
          ))}
        </div>
      ) : null}
      {item.roles ? (
        <div className="roles">
          {item.roles.map((r, k) => (
            <span key={k}>{r}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

/* ── 다음 순서 예고 ───────────────────────────────── */

export function FinaleBody({ pack }: { pack: Pack }) {
  const f = pack.finale || {};
  return (
    <div className="finale">
      {f.kicker ? <span className="kicker">{f.kicker}</span> : null}
      {f.head ? <h2>{f.head}</h2> : null}
      <div className="lineup">
        {(f.cards || []).map((c, i) => (
          <div className="card" key={i}>
            <div className="face">{c.face || ''}</div>
            <b>{c.name || ''}</b>
            {c.desc ? <em>{c.desc}</em> : null}
          </div>
        ))}
      </div>
      {f.foot ? <p className="plead">{f.foot}</p> : null}
    </div>
  );
}
