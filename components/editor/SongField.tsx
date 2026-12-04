'use client';

import { ExternalLink, Play, Search, Square } from 'lucide-react';
import { useEffect, useState } from 'react';

import { Ico, IconButton } from '../ui/IconButton';

import type { Question } from '@/lib/types';
import {
  clock,
  embedUrl,
  parseStart,
  parseYouTube,
  searchUrl,
  shortUrl,
  thumbUrl,
  watchUrl,
  type YtInfo,
} from '@/lib/youtube';

/* 노래 블록 — 유튜브 링크 한 칸과 시작 위치.
   링크는 어떤 모양으로 붙여 넣어도 영상 번호(yt)와 시작 위치(ys)로 나눠 저장합니다.
   진행 화면에서는 링크를 바꾸지 않고, 여기 한 곳에서만 정합니다. */

/** 같은 영상을 여러 번 묻지 않게 이 페이지 안에서 기억해 둡니다 */
const infoCache = new Map<string, Promise<YtInfo>>();
function fetchInfo(id: string): Promise<YtInfo> {
  let p = infoCache.get(id);
  if (!p) {
    p = fetch('/api/yt?id=' + encodeURIComponent(id))
      .then((r) => (r.ok ? (r.json() as Promise<YtInfo>) : ({ ok: false, why: 'unknown' } as YtInfo)))
      .catch(() => ({ ok: false, why: 'unknown' }) as YtInfo);
    infoCache.set(id, p);
  }
  return p;
}

interface Props {
  it: Question;
  /** 'rounds.2.q.3.' 같은 이 문제의 길 */
  path: string;
  onPut: (path: string, value: unknown) => void;
  /** 링크를 바꿀 때 — 되돌리기에 한 번씩 담습니다 */
  onPatch: (fn: (it: Question) => Question) => void;
}

export function SongField({ it, path, onPut, onPatch }: Props) {
  const id = it.yt || '';
  const [text, setText] = useState(id ? shortUrl(id) : '');
  const [bad, setBad] = useState(false);
  const [startText, setStartText] = useState(it.ys ? clock(it.ys) : '');
  const [startBad, setStartBad] = useState(false);
  const [info, setInfo] = useState<YtInfo | null>(null);
  const [listening, setListening] = useState(false);

  // 되돌리기처럼 바깥에서 링크가 바뀌면 칸도 따라갑니다
  useEffect(() => {
    if ((parseYouTube(text)?.id || '') !== id) {
      setText(id ? shortUrl(id) : '');
      setBad(false);
    }
    setListening(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  useEffect(() => {
    if ((parseStart(startText) ?? -1) !== (it.ys || 0)) {
      setStartText(it.ys ? clock(it.ys) : '');
      setStartBad(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [it.ys]);

  useEffect(() => {
    setInfo(null);
    if (!id) return;
    let alive = true;
    void fetchInfo(id).then((v) => alive && setInfo(v));
    return () => {
      alive = false;
    };
  }, [id]);

  const onLink = (v: string) => {
    setText(v);
    if (!v.trim()) {
      setBad(false);
      if (id) onPatch((q) => ({ ...without(q, 'ys'), yt: '' }));
      return;
    }
    const r = parseYouTube(v);
    if (!r) {
      setBad(true);
      return;
    }
    setBad(false);
    if (r.id === id && r.start === undefined) return;
    // 새 노래면 시작 위치도 새로 — 주소에 t= 가 있으면 그걸 씁니다
    onPatch((q) => {
      // 다른 노래가 되면, 예전 노래에 맞춰 넣어 둔 앨범 사진은 뺍니다 (유튜브 표지가 대신 뜹니다)
      const next = { ...without(q, 'ys', ...(r.id === q.yt ? [] : (['art'] as const))), yt: r.id };
      const ys = r.start ?? (r.id === q.yt ? q.ys : undefined);
      return ys ? { ...next, ys } : next;
    });
  };

  const onStart = (v: string) => {
    setStartText(v);
    const s = parseStart(v);
    setStartBad(s === null);
    if (s !== null) onPut(path + 'ys', s || undefined);
  };

  const thumb = it.art || (id ? thumbUrl(id) : '');
  const findBy = it.a || it.q || '';

  return (
    <div className="song">
      <div className="song-row">
        <input
          type="url"
          inputMode="url"
          value={text}
          // 노래 유형을 막 고른 참이면 바로 붙여 넣을 수 있게
          autoFocus={!id}
          aria-label="유튜브 링크"
          aria-invalid={bad || undefined}
          placeholder="유튜브 링크를 붙여 넣으세요"
          onChange={(e) => onLink(e.target.value)}
          onBlur={() => {
            if (bad) {
              setText(id ? shortUrl(id) : '');
              setBad(false);
            } else if (id) setText(shortUrl(id));
          }}
        />
        <label className="start">
          <span>시작</span>
          <input
            type="text"
            inputMode="numeric"
            value={startText}
            placeholder="0:00"
            aria-label="시작 위치 (분:초)"
            aria-invalid={startBad || undefined}
            disabled={!id}
            onChange={(e) => onStart(e.target.value)}
            onBlur={() => {
              setStartText(it.ys ? clock(it.ys) : '');
              setStartBad(false);
            }}
          />
        </label>
      </div>

      {bad ? <p className="hint bad">유튜브 주소를 알아보지 못했습니다. 영상 페이지의 주소를 그대로 복사해 넣어 주세요.</p> : null}
      {startBad ? <p className="hint bad">시작 위치는 1:05 처럼 분:초로 적어 주세요.</p> : null}

      {id ? (
        <div className="song-info">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {thumb ? <img className="thumb" src={thumb} alt="" /> : null}
          <div className="meta">
            {info === null ? (
              <span className="sub">영상 정보를 확인하는 중…</span>
            ) : info.ok ? (
              <>
                <b>{info.title}</b>
                <span className="sub">{info.author}</span>
              </>
            ) : info.why === 'blocked' ? (
              <span className="warn-text">
                다른 사이트에서 재생을 막아 둔 영상입니다. 진행할 때는 새 탭으로 열립니다. 같은 노래의 다른 영상을 찾아 보세요.
              </span>
            ) : info.why === 'missing' ? (
              <span className="warn-text">영상을 찾지 못했습니다. 지워졌거나 비공개일 수 있습니다.</span>
            ) : (
              <span className="sub">영상 정보를 가져오지 못했습니다. 링크는 그대로 저장됩니다.</span>
            )}
            <span className="acts">
              <IconButton
                className="btn xs"
                icon={listening ? Square : Play}
                size={16}
                label={listening ? '그만 듣기' : it.ys ? `${clock(it.ys)}부터 들어 보기` : '들어 보기'}
                onClick={() => setListening((v) => !v)}
              />
              <a
                className="btn xs text icon"
                href={watchUrl(id, it.ys)}
                target="_blank"
                rel="noopener"
                aria-label="유튜브에서 열기"
                data-tip="유튜브에서 열기"
              >
                <Ico icon={ExternalLink} size={16} />
              </a>
            </span>
          </div>
        </div>
      ) : (
        <div className="song-empty">
          <p className="hint" title="watch, youtu.be, shorts, 유튜브 뮤직 주소를 모두 알아봅니다. 주소에 t= 가 있으면 시작 위치로 넣습니다">
            유튜브 영상 주소를 그대로 붙여 넣으면 됩니다. 주소에 시작 시간이 있으면 같이 넣어 둡니다.
          </p>
          {findBy ? (
            <a className="btn xs with-icon" href={searchUrl(findBy)} target="_blank" rel="noopener">
              <Ico icon={Search} size={16} />
              &lsquo;{findBy.length > 16 ? findBy.slice(0, 16) + '…' : findBy}&rsquo; 유튜브에서 찾기
            </a>
          ) : null}
        </div>
      )}

      {listening && id ? (
        <iframe
          className="listen"
          src={embedUrl(id, it.ys)}
          title="노래 들어 보기"
          allow="autoplay; encrypted-media"
          referrerPolicy="strict-origin-when-cross-origin"
        />
      ) : null}

      <p className="hint">
        {it.art ? (
          <>
            직접 넣은 앨범 사진을 씁니다.{' '}
            <button type="button" className="linkish" onClick={() => onPatch((q) => without(q, 'art'))}>
              유튜브 표지로 바꾸기
            </button>
          </>
        ) : (
          '정답을 열면 유튜브 표지가 앨범 사진처럼 뜹니다'
        )}
      </p>
    </div>
  );
}

function without(q: Question, ...keys: (keyof Question)[]): Question {
  const n = { ...q };
  for (const k of keys) delete n[k];
  return n;
}
