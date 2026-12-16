/* 문제집의 모양. team-quiz 의 pack.js 구조를 그대로 옮긴 것이라,
   예전에 내보낸 .json 파일도 그대로 불러올 수 있습니다. */

/** 큰 글자의 종류 — 초성 · 이모티콘 · 기호(글자) */
export type Glyph = 'cho' | 'emoji' | 'sym';

export interface Question {
  /** 점수가 엉뚱한 문제에 붙지 않게 하는 이름표. 한 번 정하면 안 바꿉니다 */
  id?: string;
  k?: Glyph;
  /** 화면 가운데 크게 뜨는 글자 */
  g?: string;
  /** 글자 크기를 손으로 키울 때만 */
  size?: string;
  /** 번호 대신 붙일 이름 (BONUS 등) */
  tag?: string;
  /** 문제 문장 */
  q?: string;
  /** 안내 한 줄 */
  s?: string;
  /** 보기 */
  opts?: string[];
  /** 역할 나누기 */
  roles?: string[];
  /** 유튜브 번호 11자. 노래 문제인데 링크를 아직 안 넣었으면 빈 글자 */
  yt?: string;
  /** 노래 시작 위치(초). 처음부터면 없음 */
  ys?: number;
  /** 앨범 사진 경로 */
  art?: string;
  /** 사진 대신 쓸 글자 */
  artText?: string;
  /** 정답 */
  a?: string;
  /** 덧붙임 */
  note?: string;
  /** 문제 전문 */
  full?: string;
  /** 표로 된 정답 — [이름, 값] 짝 */
  list?: [string, string][];
}

export interface Round {
  id?: string;
  /** 라운드 이름 */
  t: string;
  /** 라운드 색 */
  c: string;
  /** 문제 유형 (lib/kinds.ts). 예전 문제집에는 없고, 없으면 문제를 보고 알아냅니다 */
  kind?: import('./kinds').RoundKind;
  tag?: string;
  /** 하는 방법 */
  how?: string;
  /** 벌칙 */
  pen?: string;
  q?: Question[];
}

/** 표지 다음 장 한 장 */
export interface Cheer {
  kicker?: string;
  /** 큰 글씨 */
  head?: string;
  /** 설명 — 여러 줄로 적을 수 있습니다 */
  foot?: string;
}

export interface StopStep {
  text: string;
  /** 굵게 강조할 줄 */
  hot?: boolean;
}

export interface Stop {
  kicker?: string;
  head?: string;
  sub?: string;
  steps?: StopStep[];
}

export interface FinaleCard {
  face?: string;
  name?: string;
  desc?: string;
}

export interface Finale {
  kicker?: string;
  head?: string;
  foot?: string;
  cards?: FinaleCard[];
}

/** 퀴즈 화면 꾸미기 (lib/looks.ts). 비어 있으면 흰 바탕, 빛 번짐, 무늬 없음, 기본 파랑입니다 */
export interface Look {
  /** 바탕 — 미리 만든 바탕 이름(BACKDROPS 의 id) 또는 직접 고른 색 '#rrggbb' */
  bg?: string;
  /** 바탕 무늬 — PATTERNS 의 id */
  pattern?: string;
  /** 빛 효과 — EFFECTS 의 id. 비어 있으면 '빛 번짐'(기본), 'none' 이면 끔 */
  fx?: string;
  /** 강조 색 — 표지, 목차, 팀 이름, 결과, 마지막 장과 진행 막대, 단추에 씁니다 */
  accent?: string;
  /** 표지의 단축키 안내를 숨깁니다 */
  hideKeys?: boolean;
}

export interface Pack {
  ver?: number;
  title?: string;
  kicker?: string;
  lede?: string;
  face?: string;
  /** 표지 다음 장 — 기본은 없고, 원하는 만큼 한 장씩 넣습니다 (lib/cheers.ts) */
  cheers?: Cheer[];
  /** 예전 문제집의 표지 다음 장(한 장뿐). 읽을 때 cheers 의 첫 장으로 옮깁니다 */
  cheer?: Cheer;
  /** 예전 '규칙 장'. 이제 화면에 나오지 않지만, 문제집에 적혀 있던 것은 지우지 않고 둡니다 */
  stop?: Stop;
  finale?: Finale;
  /** 퀴즈 화면 꾸미기 */
  look?: Look;
  rounds: Round[];
}

/** 화면에 그려지는 팀 */
export interface Team {
  id: string;
  name: string;
}

/** 문제마다 어느 팀이 이겼는지 — 열쇠는 문제의 id */
export type Scores = Record<string, string>;
