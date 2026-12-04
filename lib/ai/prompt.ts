/* Gemini 에게 보내는 말. 유형마다 무엇을 잘 만들어야 하는지 짧게 적어 둡니다. */

import { LEVELS, type AiKind, type Level } from './shape';

export interface AiRequest {
  kind: AiKind;
  topic: string;
  count: number;
  level: Level;
  /** 함께하는 사람 (예: 30대 회사 동료 20명) — 없어도 됩니다 */
  who?: string;
  /** 문제를 더할 라운드 — 라운드째 만들 때는 없음 */
  round?: { t: string; how?: string };
  /** 문제집에 이미 있는 정답 — 겹치지 않게 */
  avoid: string[];
}

export const SYSTEM = `너는 모임·회식·워크숍에서 진행자가 화면에 띄우는 단체 퀴즈의 문제를 만든다.
- 모두 한국어로 쓴다. 문장은 짧고 소리 내 읽기 쉽게.
- 사실이 확실한 것만 쓴다. 헷갈리거나 지어낸 정보, 논쟁거리, 특정인을 깎아내리는 내용은 쓰지 않는다.
- 정답은 하나로 딱 떨어져야 한다.
- 한 묶음 안에서 문제가 겹치지 않게 하고, 쉬운 것과 조금 어려운 것을 섞는다.
- 정해진 JSON 틀에 맞춰 답한다.`;

const KIND: Record<AiKind, string> = {
  cho: '초성 퀴즈: 정답 단어만 준다(초성은 앱이 직접 만든다). 모두가 아는 단어·제목·이름으로.',
  emoji: '이모티콘 퀴즈: 이모티콘 2~4개만 보고 정답을 떠올릴 수 있게. 글자나 숫자는 넣지 않는다.',
  sym: '기호 맞추기: 생활에서 본 적 있는 기호·단위·약어. 화면에 크게 띄울 짧은 것으로.',
  text: '상식 퀴즈: 진행자가 읽고 먼저 손 든 팀이 답한다. 정답은 짧은 단어나 숫자로.',
  choice: '보기 고르기: 보기 3~4개 중 정답 하나. 오답도 그럴듯하게. 정답 위치는 골고루.',
  song: '전주 듣고 노래 맞추기: 실제로 있는 노래만, 함께하는 사람들이 알 만한 곡으로. 제목과 가수만 준다.',
  relay: '문제 이어 듣기: 한 사람씩 문제를 이어 읽다가 감이 오면 맞힌다. 앞부분은 어렵게, 뒤로 갈수록 쉬운 힌트.',
};

export function userPrompt(r: AiRequest): string {
  const lines = [
    `유형 — ${KIND[r.kind]}`,
    `주제 — ${r.topic}`,
    `난이도 — ${LEVELS[r.level]}`,
    `개수 — 정확히 ${r.count}개`,
  ];
  if (r.who) lines.push(`함께하는 사람 — ${r.who}`);
  if (r.round) lines.push(`이 문제가 들어갈 라운드 — ${r.round.t}${r.round.how ? ` (${r.round.how})` : ''}`);
  else lines.push('라운드 이름과 하는 방법도 함께 지어 준다.');
  if (r.avoid.length) lines.push(`이미 있는 정답이라 쓰면 안 되는 것 — ${r.avoid.slice(0, 80).join(', ')}`);
  return lines.join('\n');
}
