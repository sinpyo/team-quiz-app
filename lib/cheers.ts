/* 표지 다음 장 — 표지와 목차 사이에 원하는 만큼 한 장씩 넣는 장입니다.
   예전 문제집에는 cheer 한 장만 있었으므로, 그 장을 첫 장으로 읽습니다. */

import type { Cheer, Pack } from './types';

/** 표지 다음 장 목록 (예전 모양도 읽습니다) */
export const cheersOf = (p: Pack): Cheer[] => p.cheers ?? (p.cheer ? [p.cheer] : []);

/** 예전 모양(cheer 한 장)을 새 모양(cheers)으로 바꿔 둡니다 — 고치기 화면이 열 때와 파일을 불러올 때 */
export function withCheers(p: Pack): Pack {
  if (!p.cheer) return p;
  const { cheer, ...rest } = p;
  return p.cheers ? rest : { ...rest, cheers: [cheer] };
}
