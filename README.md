# 단체 게임 퀴즈

친구들끼리 모여서 하는 팀 대항 퀴즈입니다. 화면에 띄워놓고 키보드로 넘기면 됩니다.
기본 문제집에 16개 라운드, 127문제가 들어 있습니다.

구글 계정으로 들어와서 **템플릿을 골라 내 문제집**을 만들고, 블록을 쌓듯 문제를 고칩니다.
링크로 나눠주되 **보는 사람은 못 고치고 고칠 사람만 따로 초대**합니다.

**올려둔 곳: https://sinpyo-quiz.vercel.app** — `main` 에 올리면 Vercel 이 알아서 다시 배포합니다.

> 로그인 없이 쓰던 예전 판은 [sinpyo/team-quiz](https://github.com/sinpyo/team-quiz) 에 그대로 있습니다.

---

## 화면

| 주소 | 하는 일 | 로그인 |
|---|---|---|
| `/` | 템플릿 목록 · 내 문제집 (로그인 전에는 소개) | 아니오 |
| `/templates/<이름 또는 번호>` | 템플릿에 든 것 확인 → 내 문제집으로 만들기 | 기본 템플릿은 아니오 |
| `/templates/<이름>/play` | 기본 템플릿을 그대로 진행해 보기 | 아니오 |
| `/play/demo` | 기본 문제집으로 바로 진행 | 아니오 |
| `/play/<보기값>` | 나눠받은 문제집으로 진행 · **고치기 없음** | 아니오 |
| `/edit/<문제집>` | 문제 고치기 (템플릿도 여기서) | 주인 또는 편집자 |
| `/share/<문제집>` | 보기 링크 · 편집 초대 · 편집자 관리 | 주인만 |
| `/invite/<초대값>` | 편집 초대 받기 | 필요 |

**보기와 편집은 아예 다른 길입니다.** 보기 링크에는 22자 무작위 값이 들어 있어
그 값을 아는 사람만 열 수 있고, 열어도 고칠 수는 없습니다. 대신 메뉴(`M`)의 `내 문제집으로 복사`
로 자기 계정에 사본을 만들면 그때부터 마음껏 고칠 수 있습니다 — **원본은 안 바뀝니다.**

권한은 전부 서버에서 확인합니다(`lib/perm.ts`). 화면에서 단추를 감추는 것은 보기
좋으라고 하는 것일 뿐이라, `/edit/<남의문제집>` 을 주소창에 직접 쳐도 막힙니다.

---

## 템플릿

처음부터 세 가지가 들어 있습니다 — **단체 게임 퀴즈**(16라운드 127문제), **준비물 없는 퀴즈**
(말로만 하는 8라운드), **빈 문제집**. 코드(`lib/templates.ts`)에 있어서 누구에게나 같고 아무도 못 고칩니다.

- 템플릿을 고르면 라운드와 문제 · 정답을 펼쳐 볼 수 있고, `이 템플릿으로 문제집 만들기` 를 누르면
  **복사본**이 내 문제집으로 생겨 바로 고치는 화면으로 갑니다. 템플릿은 안 바뀝니다
- 잘 만든 문제집은 `더 보기 → 템플릿으로 저장` 으로 **내 템플릿**이 됩니다. 다음 모임에 다시 꺼내 쓰면 됩니다
- 내 템플릿도 같은 고치기 화면에서 고칩니다

문제집과 템플릿은 같은 표(`packs`)에 들어 있고 `kind` 칸('pack' / 'template')으로 나눕니다.
그래서 권한 · 저장 · 진행 링크가 둘 다 똑같이 움직입니다.

---

## 문제 만들기

**라운드(큰 문제)** 는 두 가지입니다. `+ 라운드 추가` 를 누르면 고르는 창이 뜹니다.

| | 화면 | 예 |
|---|---|---|
| **게임 한 장** | 라운드 표지(이름 · 하는 방법 · 벌칙) 한 장. 그 화면에서 이긴 팀을 고릅니다 | 줄자 cm 맞추기, 양세찬 게임 |
| **문제가 이어지는 라운드** | 라운드 표지 뒤에 문제 화면이 이어집니다 | 초성 퀴즈, 노래 맞추기 |

**문제는 블록을 쌓아 만듭니다** (설문 만들기 도구처럼). 문제 카드는 '문제 화면' 과 '정답 공개' 두 칸으로 나뉘고,
칸마다 점선 `블록 추가` 를 누르면 넣을 수 있는 블록이 아이콘과 설명으로 뜹니다. 블록 빼기는 휴지통입니다.

- **문제 화면 블록** — 문제, 안내 한 줄, 보기, 번호 대신 이름표.
  '문제' 블록 하나에서 모양을 고릅니다: 글 / 초성 / 이모티콘 / 기호. 그림 글자(초성, 이모티콘, 기호)를 고르면
  그 아래에 작은 문장도 붙일 수 있습니다(⚖️ + '수박 한 통' 같은 미션)
- **정답 공개 블록** (→ 를 한 번 더 눌러야 열림) — 정답, 정답 덧붙임, 여러 줄 정답, 문제 전문.
  정답 공개 블록이 없으면 → 한 번에 다음 장으로 넘어갑니다 (미션처럼)
- **보기가 있으면 정답은 보기에서 고릅니다** — 정답 블록이 보기 칩으로 바뀌고, 여러 개를 고를 수 있습니다.
  고른 보기는 정답 칸(`a`)에 ", " 로 이어 저장합니다. 보기 글을 고치거나 빼면 정답도 따라 바뀝니다
- **고르는 것은 라운드 추가 때 한 번뿐** — 문제 라운드 / 노래 라운드 / 게임 한 장(`components/editor/presets.ts` 의 `PRESETS`, `SOLO`).
  보기, 여러 줄 정답, 문제 전문, 정답 없음(미션)은 블록으로 넣고 뺍니다. AI 는 모양을 한 줄로 고릅니다(`AI_SHAPES`)
- **라운드 종류는 둘뿐** (`lib/kinds.ts`) — 문제(기본)와 노래. 노래 라운드는 문제마다 유튜브 링크 블록이 늘 있고
  진행 화면에 노래 막대가 뜹니다. 문제 목록 위 `문제 | 노래` 에서 바꿉니다(노래 → 문제면 링크가 지워져서 확인을 받음)
- 예전 문제집에는 종류가 적혀 있지 않아, 노래 문제가 절반을 넘으면 노래 라운드로 봅니다.
  예전 '역할 나누기' 블록은 '예전 블록' 으로 보여 주고 빼기만 할 수 있습니다
- `문제 추가` — 마지막 문제와 같은 블록을 빈 채로 깔아 줍니다(안내 한 줄처럼 늘 같은 것은 옮겨 적음)
- 고치기 화면 맨 위의 문제집 이름은 눌러서 바로 고칩니다(저절로 저장).
- 홈의 점선 `새 문제집` 카드는 빈 문제 하나가 든 문제집을 만들고 그 문제를 펼친 채로 엽니다(`/edit/…?start=1`)
- 아이콘만으로 뜻이 통하는 단추(옮기기, 복제, 삭제, 되돌리기, 공유, 더 보기, 들어 보기)는 글자 없이 아이콘만 두고,
  마우스를 올리면 말풍선(`data-tip`)으로 이름이 뜹니다

**노래 문제**는 문제를 만들 때 유튜브 링크 한 칸만 채우면 됩니다.

- watch · youtu.be · shorts · 유튜브 뮤직 · embed 주소를 그대로 붙여 넣으면 영상 번호(`yt`)와
  시작 위치(`ys`, 주소의 `t=`)로 나눠 저장합니다. 시작 위치는 옆 칸에서 `1:05` 처럼 고칠 수도 있습니다
- 링크 아래에 영상 제목 · 채널이 뜨고(`/api/yt` 가 유튜브 oEmbed 로 확인), **들어 보기**로 그 자리에서 틀어 봅니다.
  다른 사이트에서 재생을 막아 둔 영상이면 미리 알려 줍니다
- 링크가 비어 있으면 정답 글자로 **유튜브에서 찾기**를 띄웁니다. 링크 없는 노래 블록도 저장됩니다
- 화면에는 🎵 가 알아서 뜨고, 정답을 열면 유튜브 표지가 앨범 사진처럼 뜹니다
- 진행 중에는 링크를 바꾸지 않습니다. 예전에 진행하면서 브라우저에 바꿔 둔 링크가 있으면,
  고치기 화면이 문제집으로 옮겨 넣을지 물어봅니다

**AI로 문제 만들기** (Google Gemini 무료 키)

- 라운드의 `AI로 만들기` — 3, 5, 10개를 더합니다. 문제 모양은 마지막 문제를 보고 골라 두고(`aiShapeOf()`), 창에서 바꿀 수 있습니다. 노래 라운드는 노래만.
  표 · 미션처럼 AI 로 못 만드는 모양이면 단추가 안 보입니다
- 라운드 추가 창 맨 위의 `AI로 만들기` — 문제 모양을 고르면 라운드 이름, 하는 방법, 문제까지 만듭니다
- 주제 · 개수 · 난이도 · 함께하는 사람을 받아, 결과를 고르기 목록으로 보여 주고 고른 것만 넣습니다
- 정확도를 높이는 장치
  - 유형마다 필요한 값만 받는 JSON 틀(`lib/ai/shape.ts`)을 Gemini 에게 주고, 받은 뒤 zod 로 한 번 더 검사
  - 초성은 AI 에게 정답만 받고 `lib/hangul.ts` 가 직접 계산
  - 보기는 정답이 보기 안에 있는지, 보기끼리 겹치지 않는지 검사. 이모티콘은 정말 이모티콘인지 검사
  - 노래는 제목 · 가수만 받고, 링크는 사람이 `유튜브에서 찾기`로 붙임
  - 문제집에 이미 있는 정답을 같이 보내고, 겹친 것은 뺌
- 한 사람에 하루(최근 24시간) 30번까지 — `ai_runs` 표에 누가 언제 몇 개 만들었는지만 남깁니다(주제 · 문제는 안 남김).
  무료 한도를 넘어 Gemini 가 429 를 주면 '잠시 뒤 다시' 를 보여 줍니다. 요금은 나가지 않습니다
- 모델은 `GEMINI_MODEL` 로 바꿉니다(기본 `gemini-3.5-flash`)

오른쪽 **미리보기**는 퀴즈 화면을 `/preview` 에 진짜 부품 · 진짜 CSS 로 그린 뒤 줄인 것이라
진행할 때와 똑같이 보입니다. 정답 쪽 칸을 만지면 정답이 열린 화면으로 바뀝니다.

블록은 따로 '종류' 를 적어 두지 않고 문제 데이터의 칸이 있는지로 정합니다
(`components/editor/blocks.ts`). 노래 라운드만 `round.kind: 'song'` 으로 적습니다. 그래서 문제집 모양이 예전 그대로이고, 예전 `.json` 도 그대로 열립니다.
블록을 넣고 아직 비워 둔 칸은 저장할 때 `sanitizePack()` 이 걸러 냅니다(노래 링크 칸만 빈 채로 남깁니다).

---

## 진행하는 법

노트북을 TV나 빔에 연결하고 링크를 연 다음, `F`를 눌러 전체화면으로 만드세요.

| 키 | 하는 일 |
|---|---|
| `→` `Space` | 정답 공개 → 다음 화면 |
| `←` | 정답 다시 덮기 → 이전 화면 |
| `[` `]` | 라운드 통째로 건너뛰기 |
| `P` | 노래 재생 · 멈춤 (문제 만들 때 정한 시작 위치부터) |
| `F` | 전체화면 |
| `M` | 라운드 이동 메뉴 |
| `E` | 문제 고치기 (고칠 수 있는 사람만) |

팀 이름과 점수는 **각자 브라우저에** 저장됩니다. 서버에 올리지 않습니다.
한 번 연 퀴즈는 브라우저가 받아 두므로, **모임 자리에서 인터넷이 끊겨도** 같은 링크로 열립니다.

`Ctrl+P` (맥은 `⌘P`) 를 누르면 한 화면이 한 장씩, 정답까지 다 보이게
**가로 A4 150쪽**으로 나옵니다. 진행자용 대본으로 쓰기 좋습니다.

---

## 돌려보기

```bash
npm install
cp .env.example .env.local     # 값을 채우세요
npx drizzle-kit migrate        # 표 만들기
npm run dev                    # http://localhost:3000
```

구글 키가 아직 없다면 `.env.local` 에 `DEV_FAKE_LOGIN=1` 을 넣으세요.
`/api/auth/dev?who=이름` 으로 로그인한 셈 치고 나머지를 다 써볼 수 있습니다.
이 길은 **올려둔 곳에서는 아예 없습니다.**

| 명령 | 하는 일 |
|---|---|
| `npm run dev` | 고치면서 보기 |
| `npm run build` | 올릴 것 만들기 |
| `npm run typecheck` | 타입만 검사 |
| `npx drizzle-kit generate` | 표 모양이 바뀌면 SQL 만들기 |
| `npx drizzle-kit migrate` | 그 SQL 을 데이터베이스에 적용 |

### 처음 한 번 준비할 것

1. **Google Cloud 콘솔** — 프로젝트 만들기 → **Google 인증 플랫폼** →
   브랜딩(앱 이름 · 지원 메일) · 대상은 **외부** →
   클라이언트 만들기 → **웹 애플리케이션** → 승인된 리디렉션 URI 두 개:
   `http://localhost:3000/api/auth/callback` · `https://<올린주소>/api/auth/callback` →
   나온 **클라이언트 ID · 보안 비밀번호**를 `GOOGLE_CLIENT_ID` · `GOOGLE_CLIENT_SECRET` 에.
   이름 · 메일 · 프로필 사진(openid · email · profile)만 받으므로 민감한 권한 심사는 필요 없습니다.
   게시 상태가 **테스트**이면 테스트 사용자로 등록한 사람만 들어올 수 있으니, 모두 쓰게 하려면 **앱 게시**를 누르세요
2. **Neon** — 프로젝트를 만들고 연결 문자열을 `DATABASE_URL` 에. 표는 `drizzle-kit migrate` 로 만듭니다
   (`drizzle/0000_init.sql`, `0001_ai_runs.sql`)
3. **Google AI Studio** — API 키를 만들어 `GEMINI_API_KEY` 에 (무료 등급, 결제 수단 필요 없음)
4. **Vercel** — 이 저장소를 연결하고 환경변수 여섯 개를 넣기
   (`DATABASE_URL` · `GOOGLE_CLIENT_ID` · `GOOGLE_CLIENT_SECRET` · `SESSION_SECRET` · `NEXT_PUBLIC_SITE_URL` · `GEMINI_API_KEY`)

구글 로그인은 `lib/google.ts` 에 직접 썼습니다. state(엉뚱한 곳에서 이어진 로그인 막기) ·
PKCE(가로챈 code 로 못 쓰게) · nonce(남의 토큰 끼워 넣기 막기)를 쓰고, 구글이 준 id_token 은
구글 공개 열쇠로 서명을 확인한 뒤에야 믿습니다.

---

## 디자인 (KRDS)

모든 화면의 글자 크기 · 굵기 · 줄 간격 · 여백 · 색은 **KRDS(대한민국 정부 디자인 시스템) v1.0.0** 값을 씁니다.
글꼴은 **Pretendard** 하나입니다(`pretendard` 패키지의 dynamic subset — 화면에 필요한 글자 조각만 내려받습니다).

- 값은 **`app/krds.css` 한 곳에만** 있습니다. 출처는 공식 저장소 `KRDS-uiux/krds-uiux` 의
  `tokens/figma_token.json` 으로, Figma 커뮤니티 파일 `KRDS_v1.0.0` 에서 뽑은 값과 같습니다
- KRDS 는 `1rem = 10px` 로 적고 이 앱은 `1rem = 16px` 그대로라, **px 이 같도록** 고쳐 적었습니다
  (KRDS `1.7rem` = 17px = 앱 `1.0625rem`)
- 새 값을 만들지 말고 KRDS 값에서 고르세요. 한눈에 보려면 **`/design`** 을 여세요

| KRDS 이름 | 앱 변수 | 값 |
|---|---|---|
| font-family | `--krds-font` | Pretendard Variable |
| font-weight regular / bold | `--krds-weight-regular` / `--krds-weight-bold` | 400 / 700 (이 둘만 씁니다) |
| line-height | `--krds-line-height` | 1.5 |
| display large / medium / small | `--krds-display-large` … `-small` | 60 / 44 / 36px · 767px 이하 44 / 32 / 28px |
| heading xlarge … xxsmall | `--krds-heading-xlarge` … `-xxsmall` | 40 / 32 / 24 / 19 / 17 / 15px · 767px 이하 28 / 24 / 22 / 19 / 17 / 15px |
| body large … xsmall | `--krds-body-large` … `-xsmall` | 19 / 17 / 15 / 13px |
| label large … xsmall | `--krds-label-large` … `-xsmall` | 19 / 17 / 15 / 13px |
| gap-1 … gap-12 | `--krds-gap-1` … `-12` | 2 / 4 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 / 64 / 80px |
| padding-1 … padding-10 | `--krds-padding-1` … `-10` | 2 / 4 / 8 / 10 / 12 / 16 / 20 / 24 / 32 / 40px |
| size-height-1 … 9 | `--krds-height-1` … `-9` | 8 / 16 / 20 / 24 / 32 / 40 / 48 / 56 / 64px |
| radius xsmall … xlarge, max | `--krds-radius-xsmall` … `-xlarge`, `-max` | 2 / 4 / 6 / 8(medium-3) / 10 / 12px, 알약 |
| light 기본 색 (primary · secondary · gray · point · danger · warning · success · information · graphic) | `--krds-primary-50` 처럼 `--krds-<색>-<단계>` | 공식 값 그대로 |
| light 글자 basic / subtle / disabled / primary | `--krds-text-basic` / `-subtle` / `-disabled` / `-primary` | gray-90 / gray-70 / gray-40 / primary-60 |
| light 바탕 · 테두리 · 구분선 | `--krds-surface-*` · `--krds-border-*` · `--krds-divider-*` | white, gray-5 · gray-20 / 30 / 60, primary-50 |
| 단추 primary / secondary / tertiary / text | `.btn.primary` / `.secondary` / (기본) / `.text` | primary-50 채움 / primary-5 바탕 + primary-50 테두리 / gray-60 테두리 / 테두리 없음 |
| 단추 xsmall / small / medium / large | `.btn.xs` / `.sm` / (기본) / `.lg` | 32 / 40 / 48 / 56px |
| 입력칸 | `input` · `select` · `textarea` | 48px, gray-60 테두리 (문제 고치기 화면은 small 40px) |
| 초점 표시 | `--krds-focus` | primary-50, 4px 링 |
| 덮개 (모달 뒤) | `--krds-background-dim` | black 75% |

**퀴즈 화면의 크기** — 화면 높이를 45칸으로 나눈 `--u` 를 단위로, KRDS 단계에 맞춰 곱해서 씁니다
(`app/globals.css` 맨 위). 높이 720px 에서 `--u` 가 16px 이라 KRDS 크기와 똑같고, 1080px 이면 1.5배가 됩니다.
4:3 처럼 좁은 화면은 가로 64칸에 맞춰 줄입니다. 초성 · 이모티콘 같은 큰 그림 글자만 예외입니다.
문제 고치기 화면의 미리보기도 1280×720 이라 KRDS 크기 그대로입니다.

**라운드 색** — `lib/colors.ts` 의 KRDS 50 · 60단계 16가지에서 고릅니다. 모두 흰 바탕에서 글자로 써도
4.5:1 이상인 색입니다. 예전 형광색으로 저장된 문제집은 **그릴 때만** 짝지은 KRDS 색으로 바꿔 보여주고
(저장된 값은 그대로), 직접 고른 색은 흰 바탕에서 읽힐 때까지 어둡게 해서 씁니다.
라운드 색은 탭 · 문제 번호 · 정답 왼쪽 띠 · 라운드 표지 번호에만 씁니다.

---

## 짜임새

```
app/
  krds.css                KRDS 값 (색 · 글자 · 간격 · 둥글기 · 높이) — 값은 여기에만
  base.css                모든 화면의 바탕 (Pretendard · 흰 바탕 · 초점 표시)
  globals.css             퀴즈 화면 (인쇄 규칙 포함 — 손대지 마세요)
  ui.css                  목록 · 공유 · 초대  (.page 안쪽에만 걸립니다)
  editor.css              문제 고치기        (.ed 안쪽에만 걸립니다)
  page.tsx                템플릿 · 내 문제집 / 소개
  templates/[id] · templates/[id]/play
  play/demo · play/[token] · edit/[packId] · share/[packId] · invite/[token]
  preview                 문제 고치기 화면이 iframe 으로 띄우는 한 장짜리 미리보기
  design                  KRDS 값을 한눈에 보는 확인 화면 (메뉴에는 없음)
  api/auth/{google,callback,logout,dev}
  api/packs (만들기: 템플릿에서 · 문제집에서 템플릿으로) · api/packs/[id] · api/packs/copy
  api/packs/[id]/invites · api/packs/[id]/editors/[userId] · api/invites/[token]
  api/yt                  노래 링크의 영상 제목 · 채널 · 재생 막힘 확인 (로그인 필요)
  api/ai/questions        AI 로 문제 만들기 (로그인 필요, 하루 30번)
components/
  deck/                   퀴즈 화면 (PreviewStage 는 미리보기용 한 장)
  editor/                 문제 고치기 — blocks(블록), presets(라운드 고르기, AI 모양), Picker, Preview, QuestionCard
  ui/IconButton           아이콘 단추 (lucide-react). 아이콘만 있으면 aria-label 과 title 을 같이 붙입니다
  TemplateGrid · TemplateActions · PackOutline · PackList · SharePanel · AcceptInvite · GoogleButton
  MoreMenu                '더 보기' 펼침 메뉴 · TokenValue  /design 에서 실제 값을 읽어 보여줌
lib/
  types · defaultPack · templates · buildSlides · previewTarget · pack · storage · ids
  colors                  라운드 색 16가지와 예전 색 → KRDS 색 바꾸기
  kinds                   라운드 종류(문제 / 노래) — 넣을 수 있는 블록, 종류 알아내기, 바꾸기
  hangul                  한글 초성 뽑기
  ai/kinds · shape · prompt · gemini   AI 로 만들 수 있는 유형 · 받는 틀과 검사 · 보내는 말 · Gemini 부르기
  youtube                 유튜브 주소 알아보기 (영상 번호 · 시작 위치) — 고치기 · 진행 · 서버가 같이 씀
  db · schema · auth · google · perm · library · site
public/art/               앨범 사진 · public/sw.js  인터넷 없이 볼 수 있게 받아두는 일꾼
drizzle/                  표를 만드는 SQL
```

### 손대면 안 되는 곳

퀴즈 화면은 예전 `team-quiz` 의 손으로 쓴 HTML 을 React 로 옮긴 것입니다.

- **150장을 전부 그려 둡니다.** 지금 장만 `.on` 이 붙어 보입니다.
  지금 장만 그리면 `Ctrl+P` 가 한 장만 뽑힙니다
- **`globals.css` 맨 아래 `@media print`** — A4 가로 · 쪽나눔 · 인쇄 때 정답과
  앨범 사진을 강제로 펼치는 규칙입니다
- **유튜브 재생기는 `YouTubeBar` 안에만** 둡니다. 재생 시간이 흐를 때마다
  150장이 다시 그려지지 않게 하려는 것입니다

옮긴 뒤 원본과 대조했습니다 — 인쇄 **150쪽**, 그중 149쪽은 글자까지 완전히 같고,
1쪽(표지)만 `E 문제 고치기` 안내가 빠졌습니다(보기 전용이라 의도한 차이입니다).

### 문제집

`lib/defaultPack.ts` 가 기본 문제집이고, 사람이 만든 문제집은 `packs.data` 에
같은 모양으로 들어갑니다. 예전 `pack.js` 와 모양이 같아서 그때 내보낸 `.json` 을
그대로 불러올 수 있습니다. 밖에서 들어온 문제집은 저장 전에 반드시
`lib/pack.ts` 의 `sanitizePack()` 을 지나갑니다.

문제마다 붙어 있는 `id` 는 점수가 엉뚱한 문제에 붙지 않게 하는 이름표라서
건드리지 마세요. 남의 문제집을 복사할 때는 이름표를 새로 붙여서,
그 사람 점수가 따라오지 않게 합니다.
