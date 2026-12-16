'use client';

import { useCallback, useEffect, useImperativeHandle, useRef, useState } from 'react';

import { Pause, Play, RotateCcw } from 'lucide-react';

import { clock, watchUrl } from '@/lib/youtube';

/* 노래 재생 막대.
   유튜브 재생기는 React 밖에서 도는 물건이라 여기 한 군데에 가둬 둡니다.
   재생 시간이 흘러도 슬라이드 150장이 다시 그려지지 않게 하려는 것입니다. */

interface Player {
  loadVideoById(o: { videoId: string; startSeconds?: number }): void;
  playVideo(): void;
  pauseVideo(): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getPlayerState(): number;
}

interface YTNamespace {
  Player: new (el: HTMLElement, opts: Record<string, unknown>) => Player;
}

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

/** 재생기 불러오기는 페이지에 한 번뿐입니다 (개발 모드에서 두 번 실행돼도 안전) */
let apiPromise: Promise<YTNamespace> | null = null;
function loadApi(): Promise<YTNamespace> {
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<YTNamespace>((resolve, reject) => {
    if (window.YT?.Player) {
      resolve(window.YT);
      return;
    }
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      if (window.YT) resolve(window.YT);
      else reject(new Error('재생기를 불러오지 못했습니다'));
    };
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    tag.onerror = () => reject(new Error('재생기를 불러오지 못했습니다'));
    document.head.appendChild(tag);
    setTimeout(() => reject(new Error('재생기를 불러오지 못했습니다')), 8000);
  });
  return apiPromise;
}

export type YouTubeAction = 'toggle' | 'restart' | 'back' | 'fwd';

export interface YouTubeHandle {
  act: (what: YouTubeAction) => void;
  pause: () => void;
}

interface Props {
  /** 지금 화면이 노래 문제인지 — 링크가 아직 없어도 막대를 띄워 알려줍니다 */
  song: boolean;
  /** 지금 화면의 유튜브 번호. 링크가 없으면 null */
  videoId: string | null;
  /** 시작 위치(초) — 문제 만들 때 정한 곳부터 틉니다 */
  start: number;
  /** 이 곡을 가리키는 이름표 — 곡이 바뀌었는지 가릅니다 */
  songKey: string | null;
  onToast: (msg: string) => void;
  ref?: React.Ref<YouTubeHandle>;
}

/* 링크는 문제 만들 때 한 곳에서만 정합니다. 진행 중에는 바꾸지 않습니다 */
const FIX = '문제 고치기에서 다른 링크를 넣어 주세요';

export function YouTubeBar({ song, videoId, start, songKey, onToast, ref }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<Player | null>(null);
  const loadedKey = useRef<string | null>(null);

  const [ready, setReady] = useState(false);
  const [dead, setDead] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [at, setAt] = useState(0);

  /* 유튜브가 재생을 거절했을 때, 왜 그런지 나눠서 알려줍니다 */
  const onError = useCallback(
    (code: number) => {
      // 153 은 '어디서 왔는지 모르겠다' 는 뜻입니다
      if (code === 153) {
        setBlocked(true);
        onToast('여기서는 바로 못 틉니다. ▶ 유튜브에서 열기 로 여세요');
      } else if (code === 101 || code === 150) {
        setBlocked(true);
        onToast('이 영상은 다른 사이트에서 트는 게 막혀 있어, 유튜브에서 열기로 엽니다');
      } else if (code === 100) {
        onToast('이 영상이 사라졌습니다. ' + FIX);
      } else {
        onToast('재생하지 못했습니다. ' + FIX);
      }
    },
    [onToast],
  );

  useEffect(() => {
    let alive = true;
    loadApi()
      .then((YT) => {
        if (!alive || playerRef.current || !hostRef.current) return;
        // 재생기가 이 칸을 iframe 으로 갈아치우므로, React 가 건드리지 않는
        // 빈 칸을 하나 새로 만들어서 내줍니다
        const mount = document.createElement('div');
        hostRef.current.appendChild(mount);
        playerRef.current = new YT.Player(mount, {
          width: '2',
          height: '2',
          playerVars: { controls: 0, disablekb: 1, modestbranding: 1, rel: 0, playsinline: 1 },
          events: {
            onReady: () => alive && setReady(true),
            onStateChange: () => {
              if (!alive) return;
              try {
                setPlaying(playerRef.current?.getPlayerState() === 1);
              } catch {
                setPlaying(false);
              }
            },
            onError: (e: { data?: number }) => alive && onError(e?.data ?? 0),
          },
        });
      })
      .catch(() => {
        if (alive) setDead(true);
      });
    return () => {
      alive = false;
    };
    // 재생기는 페이지가 사는 동안 한 번만 만듭니다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* 재생 중일 때만 시계를 돌립니다 */
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      try {
        setAt(playerRef.current?.getCurrentTime() ?? 0);
      } catch {
        /* 무시 */
      }
    }, 400);
    return () => clearInterval(t);
  }, [playing]);

  const act = useCallback(
    (what: YouTubeAction) => {
      if (!songKey) return;
      if (!videoId) {
        onToast('이 문제에는 노래 링크가 없습니다');
        return;
      }

      const p = playerRef.current;
      if (!ready || !p) {
        onToast('재생기를 아직 불러오는 중입니다');
        return;
      }

      try {
        if (loadedKey.current !== songKey) {
          // 이 곡을 처음 트는 경우
          p.loadVideoById({ videoId, startSeconds: start });
          loadedKey.current = songKey;
          setAt(start);
        } else if (what === 'toggle') {
          if (p.getPlayerState() === 1) p.pauseVideo();
          else p.playVideo();
        } else if (what === 'restart') {
          p.seekTo(start, true);
          p.playVideo();
        } else if (what === 'back') {
          p.seekTo(Math.max(0, p.getCurrentTime() - 5), true);
          setAt(Math.max(0, p.getCurrentTime() - 5));
        } else if (what === 'fwd') {
          p.seekTo(p.getCurrentTime() + 5, true);
          setAt(p.getCurrentTime() + 5);
        }
      } catch {
        onToast('재생하지 못했습니다. ' + FIX);
      }
    },
    [videoId, start, songKey, ready, onToast],
  );

  const pause = useCallback(() => {
    try {
      playerRef.current?.pauseVideo();
    } catch {
      /* 무시 */
    }
  }, []);

  useImperativeHandle(ref, () => ({ act, pause }), [act, pause]);

  /* 노래가 있는 화면에서만 아래 막대가 두꺼워집니다.
     좁은 화면(휴대폰)에서는 단추가 두 줄로 접혀 막대가 더 높아지므로, 아래 막대(#dock) 전체의 실제 높이를 재서
     장 아래 여백(--dock)으로 씁니다. 안 그러면 막대가 승리 팀 단추를 덮어 누를 수 없습니다 */
  useEffect(() => {
    document.body.classList.toggle('yt-on', song);
    const dock = document.getElementById('dock');
    let ro: ResizeObserver | null = null;
    if (song && dock && typeof ResizeObserver !== 'undefined') {
      const fit = () => {
        const h = dock.getBoundingClientRect().height;
        if (h > 0) document.body.style.setProperty('--dock', Math.ceil(h) + 'px');
      };
      ro = new ResizeObserver(fit);
      ro.observe(dock);
      fit();
    }
    return () => {
      ro?.disconnect();
      document.body.classList.remove('yt-on');
      document.body.style.removeProperty('--dock');
    };
  }, [song]);

  /* 다른 노래로 넘어가면 '막힘' 표시를 새로 봅니다 */
  useEffect(() => {
    setBlocked(false);
  }, [videoId]);

  const here = songKey !== null && loadedKey.current === songKey;

  return (
    <>
      <div id="yt">
        {!song ? null : !videoId ? (
          <span className="warn">이 문제에는 노래 링크가 없습니다. 문제 고치기에서 넣어 주세요</span>
        ) : dead || blocked ? (
          <>
            {/* 여기서 바로 못 트는 경우에는 유튜브를 새 탭으로 여는 단추를 대신 내줍니다 */}
            <a
              className="play"
              href={watchUrl(videoId, start)}
              target="_blank"
              rel="noopener"
            >
              유튜브에서 열기
            </a>
            <span className="warn">여기서 바로 트는 게 막혀서, 새 탭으로 엽니다</span>
          </>
        ) : (
          <>
            <button type="button" className="play" onClick={() => act('toggle')}>
              {playing ? <Pause size={18} strokeWidth={2} aria-hidden="true" /> : <Play size={18} strokeWidth={2} aria-hidden="true" />}
              {playing ? '일시정지' : '노래 재생'}
            </button>
            <button type="button" onClick={() => act('restart')}>
              <RotateCcw size={16} strokeWidth={2} aria-hidden="true" />
              {start ? '시작 위치로' : '처음부터'}
            </button>
            <button type="button" onClick={() => act('back')}>
              −5초
            </button>
            <button type="button" onClick={() => act('fwd')}>
              +5초
            </button>
            <span className="t">{clock(here ? at : start)}</span>
          </>
        )}
      </div>
      <div id="yt-host" aria-hidden="true" ref={hostRef} />
    </>
  );
}
