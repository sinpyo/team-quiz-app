import { ArrowLeft, Plus, Trash2, X } from 'lucide-react';

import { MoreMenu } from '@/components/MoreMenu';
import { TokenValue } from '@/components/TokenValue';
import { ROUND_COLORS, contrastOnWhite } from '@/lib/colors';
import { vars } from '@/lib/css';
import '../ui.css';
import './design.css';

export const metadata = { title: '디자인 확인 | 단체 게임 퀴즈', robots: { index: false } };

/* 메뉴에는 없는 확인용 페이지입니다. 색 · 글자 · 단추 · 입력칸 · 카드를 한 화면에 모아
   KRDS(대한민국 정부 디자인 시스템) v1.0.0 값과 맞는지 한눈에 봅니다.
   적힌 숫자는 브라우저가 실제로 쓰는 CSS 값을 읽어서 보여 줍니다. */

const STEPS = [5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95];
const FAMILIES: { name: string; steps: number[] }[] = [
  { name: 'primary', steps: STEPS },
  { name: 'secondary', steps: STEPS },
  { name: 'gray', steps: [0, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 95, 100] },
  { name: 'point', steps: STEPS },
  { name: 'danger', steps: STEPS },
  { name: 'warning', steps: STEPS },
  { name: 'success', steps: STEPS },
  { name: 'information', steps: STEPS },
  { name: 'graphic', steps: [10, 30, 50, 70, 90] },
];

const TYPE: { group: string; items: { name: string; v: string; bold?: boolean }[] }[] = [
  {
    group: 'Display',
    items: [
      { name: 'Large', v: '--krds-display-large', bold: true },
      { name: 'Medium', v: '--krds-display-medium', bold: true },
      { name: 'Small', v: '--krds-display-small', bold: true },
    ],
  },
  {
    group: 'Heading',
    items: [
      { name: 'XLarge', v: '--krds-heading-xlarge', bold: true },
      { name: 'Large', v: '--krds-heading-large', bold: true },
      { name: 'Medium', v: '--krds-heading-medium', bold: true },
      { name: 'Small', v: '--krds-heading-small', bold: true },
      { name: 'XSmall', v: '--krds-heading-xsmall', bold: true },
      { name: 'XXSmall', v: '--krds-heading-xxsmall', bold: true },
    ],
  },
  {
    group: 'Body',
    items: [
      { name: 'Large', v: '--krds-body-large' },
      { name: 'Medium', v: '--krds-body-medium' },
      { name: 'Small', v: '--krds-body-small' },
      { name: 'XSmall', v: '--krds-body-xsmall' },
    ],
  },
  {
    group: 'Label',
    items: [
      { name: 'Large', v: '--krds-label-large' },
      { name: 'Medium', v: '--krds-label-medium' },
      { name: 'Small', v: '--krds-label-small' },
      { name: 'XSmall', v: '--krds-label-xsmall' },
    ],
  },
];

const GAPS = Array.from({ length: 12 }, (_, i) => `--krds-gap-${i + 1}`);
const RADII = ['xsmall', 'small', 'medium', 'medium-3', 'large', 'xlarge'].map((r) => `--krds-radius-${r}`);

export default function DesignPage() {
  return (
    <main className="page design">
      <div className="wrap">
        <a className="back" href="/">
          <ArrowLeft size={18} strokeWidth={1.75} aria-hidden="true" />
          처음으로
        </a>
        <div className="top">
          <h1>디자인 확인</h1>
        </div>
        <p className="lede">
          KRDS v1.0.0 값을 그대로 옮겼습니다. KRDS 는 1rem 을 10px 로 잡고 적지만, 이 앱은 브라우저 기본값(1rem = 16px)을
          그대로 두고 같은 px 가 나오게 바꿔 적었습니다. 글꼴은 Pretendard 하나, 굵기는 보통(400)과 굵게(700) 둘, 줄
          간격은 1.5 입니다.
        </p>

        <section className="sec">
          <div className="sec-head">
            <h2>색</h2>
            <p>KRDS 기본 색(light). 칸 아래 값은 지금 화면이 쓰는 값입니다.</p>
          </div>
          <div className="fams">
            {FAMILIES.map((f) => (
              <div className="fam" key={f.name}>
                <b>{f.name}</b>
                <div className="chips">
                  {f.steps.map((s) => (
                    <div className="sw" key={s}>
                      <i style={vars({ '--c': `var(--krds-${f.name}-${s})` })} />
                      <span>{s}</span>
                      <TokenValue name={`--krds-${f.name}-${s}`} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="sec">
          <div className="sec-head">
            <h2>라운드 색</h2>
            <p>흰 바탕에서 글자로 써도 읽히는 KRDS 50, 60 단계만 씁니다. 숫자는 흰 바탕과의 대비(4.5 이상이면 통과)입니다.</p>
          </div>
          <div className="rounds">
            {ROUND_COLORS.map((c, i) => (
              <div className="rc" key={c.hex} style={vars({ '--c': c.hex })}>
                <span className="tab">{i + 1}</span>
                <span className="qno">문제 {i + 1}</span>
                <span className="t">
                  {c.name}
                  <code>{c.hex}</code>
                </span>
                <em>{contrastOnWhite(c.hex).toFixed(2)} : 1</em>
              </div>
            ))}
          </div>
        </section>

        <section className="sec">
          <div className="sec-head">
            <h2>글자</h2>
            <p>Pretendard. 제목은 굵게(700), 본문과 단추 글자는 보통(400). 767px 이하 화면에서는 Display 와 큰 Heading 이 한 단계 작아집니다.</p>
          </div>
          <div className="types">
            {TYPE.map((g) => (
              <div key={g.group} className="tgroup">
                <h3>{g.group}</h3>
                {g.items.map((t) => (
                  <div className="trow" key={t.v}>
                    <span className="tname">
                      {t.name}
                      <TokenValue name={t.v} as="px" />
                    </span>
                    <span className="tsample" style={vars({ fontSize: `var(${t.v})`, fontWeight: t.bold ? 700 : 400 })}>
                      팀 대항 퀴즈 123
                    </span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>

        <section className="sec">
          <div className="sec-head">
            <h2>단추</h2>
            <p>xsmall 32 / small 40 / medium 48 / large 56px. 한 구역에 강조(primary) 단추는 하나만 둡니다.</p>
          </div>
          <div className="grid-rows">
            {(['primary', 'secondary', '', 'text'] as const).map((kind) => (
              <div className="row" key={kind || 'tertiary'}>
                <span className="lab">{kind || 'tertiary'}</span>
                <button type="button" className={`btn xs ${kind}`}>xsmall</button>
                <button type="button" className={`btn sm ${kind}`}>small</button>
                <button type="button" className={`btn ${kind}`}>medium</button>
                <button type="button" className={`btn lg ${kind}`}>large</button>
                <button type="button" className={`btn sm ${kind}`} disabled>
                  누를 수 없음
                </button>
              </div>
            ))}
            <div className="row">
              <span className="lab">기타</span>
              <button type="button" className="btn sm text danger icon" aria-label="블록 빼기 (휴지통)" title="블록 빼기 (휴지통)">
                <Trash2 size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button type="button" className="btn sm text icon" aria-label="칸 빼기 (X)" title="칸 빼기 (X)">
                <X size={18} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <button type="button" className="btn sm secondary with-icon">
                <Plus size={18} strokeWidth={1.75} aria-hidden="true" />
                문제 추가
              </button>
              <MoreMenu>
                <button type="button">템플릿으로 저장</button>
                <button type="button">파일로 내보내기</button>
                <hr />
                <button type="button" className="danger">지우기</button>
              </MoreMenu>
              <div className="seg" role="radiogroup" aria-label="예시">
                <button type="button" role="radio" aria-checked="true" className="on">
                  문제 화면
                </button>
                <button type="button" role="radio" aria-checked="false">
                  정답 공개
                </button>
              </div>
            </div>
          </div>
        </section>

        <section className="sec">
          <div className="sec-head">
            <h2>입력칸</h2>
            <p>기본 48px(고치는 화면은 40px). 테두리 gray 60, 고를 때 primary 50, 틀렸을 때 danger 50.</p>
          </div>
          <div className="card">
            <div className="form-grid">
              <label className="f">
                <span>
                  라운드 이름 <em>설명은 이름 아래 줄에 13px, 옅은 회색, 자간 -0.01em</em>
                </span>
                <input type="text" defaultValue="초성 퀴즈" />
              </label>
              <label className="f">
                <span>비어 있는 칸</span>
                <input type="text" placeholder="예: 보너스" />
              </label>
              <label className="f">
                <span>틀린 칸</span>
                <input type="text" defaultValue="잘못된 주소" aria-invalid="true" />
              </label>
              <label className="f">
                <span>쓸 수 없는 칸</span>
                <input type="text" defaultValue="잠김" disabled />
              </label>
              <label className="f">
                <span>고르기</span>
                <select defaultValue="14">
                  <option value="7">일주일</option>
                  <option value="14">2주</option>
                </select>
              </label>
              <label className="f">
                <span>작은 칸 (40px)</span>
                <input type="text" className="sm" defaultValue="작게" />
              </label>
            </div>
            <label className="f" style={{ marginTop: 'var(--krds-gap-5)' }}>
              <span>여러 줄</span>
              <textarea rows={3} defaultValue="팀에서 한 명씩 나눠서 제목, 가수, 한 소절을 맡습니다." />
            </label>
          </div>
        </section>

        <section className="sec">
          <div className="sec-head">
            <h2>카드, 배지, 알림</h2>
            <p>카드는 흰 바탕, gray 20 테두리, 둥글기 12px. 배지는 높이 24px, 둥글기 4px.</p>
          </div>
          <div className="tpl-grid">
            <div className="card">
              <h2>카드 제목 (Heading Small)</h2>
              <p className="lede">카드 설명은 Body Small, gray 70 글자입니다.</p>
              <div className="row">
                <span className="badge">기본</span>
                <span className="badge primary">내 템플릿</span>
                <span className="badge success">완료</span>
                <span className="badge point">보너스</span>
              </div>
            </div>
            <div className="stack">
              <p className="info">알림: 미리보기 주소에서 먼저 확인하세요.</p>
              <p className="ok">템플릿으로 저장했습니다.</p>
              <p className="warn">저장하지 못했습니다. 인터넷을 확인해 주세요.</p>
            </div>
          </div>
        </section>

        <section className="sec">
          <div className="sec-head">
            <h2>간격과 둥글기</h2>
            <p>KRDS gap 1~12 와 radius 단계입니다.</p>
          </div>
          <div className="gaps">
            {GAPS.map((g, i) => (
              <div className="gap" key={g}>
                <i style={vars({ width: `var(${g})` })} />
                <span>gap {i + 1}</span>
                <TokenValue name={g} as="px" />
              </div>
            ))}
          </div>
          <div className="radii">
            {RADII.map((r) => (
              <div className="rad" key={r}>
                <i style={vars({ borderRadius: `var(${r})` })} />
                <span>{r.replace('--krds-radius-', '')}</span>
                <TokenValue name={r} as="px" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
