/* 한글 초성 뽑기. AI 는 초성을 자주 틀리므로 정답만 받고 초성은 여기서 계산합니다.
   '써니' → 'ㅆㄴ', '위플래쉬' → 'ㅇㅍㄹㅅ'. 띄어쓰기 · 숫자 · 영어는 그대로 둡니다. */

const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ';
const FIRST = 0xac00;
const LAST = 0xd7a3;

export function choseong(text: string): string {
  let out = '';
  for (const ch of text) {
    const c = ch.codePointAt(0)!;
    out += c >= FIRST && c <= LAST ? CHO[Math.floor((c - FIRST) / 588)] : ch;
  }
  return out.replace(/\s+/g, ' ').trim();
}

/** 한글 글자가 하나라도 있는지 — 초성 문제의 정답으로 쓸 수 있는지 봅니다 */
export const hasHangul = (s: string) => /[가-힣]/.test(s);
