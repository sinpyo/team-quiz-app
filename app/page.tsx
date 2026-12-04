import { GoogleButton } from '@/components/GoogleButton';
import { LegalLinks } from '@/components/LegalLinks';
import { NewPackCard } from '@/components/NewPackCard';
import { PackList } from '@/components/PackList';
import { TemplateGrid } from '@/components/TemplateGrid';
import { currentUser } from '@/lib/auth';
import { myLibrary } from '@/lib/library';
import { fakeLoginOn, googleReady } from '@/lib/site';
import './ui.css';

export const dynamic = 'force-dynamic';

const REASON: Record<string, string> = {
  cancelled: '로그인을 취소하셨습니다.',
  'google-not-set': '구글 로그인이 아직 준비되지 않았습니다.',
  'bad-state': '로그인이 올바르게 이어지지 않았습니다. 다시 해주세요.',
  'token-failed': '구글과 이야기하지 못했습니다. 다시 해주세요.',
  'bad-token': '구글에서 받은 정보를 확인하지 못했습니다. 다시 해주세요.',
  'no-code': '로그인이 끝나지 않았습니다. 다시 해주세요.',
  'login-failed': '로그인하지 못했습니다. 다시 해주세요.',
};

export default async function Home({ searchParams }: { searchParams: Promise<{ err?: string }> }) {
  const { err } = await searchParams;
  const me = await currentUser();

  if (!me) {
    return (
      <main className="page">
        <div className="wrap narrow">
          <div className="brand">
            <span aria-hidden="true">🎲</span> 단체 게임 퀴즈
          </div>
          <div className="banner hero">
            <div className="faces" aria-hidden="true">
              <span>🎲</span>
              <span>🎵</span>
              <span>🏆</span>
            </div>
            <h1>모여서 하는 팀 대항 퀴즈</h1>
            <p>
              화면에 띄워 놓고 키보드로 넘기면 됩니다. 템플릿을 골라 내 문제집을 만들고, 원하는 대로 고쳐 쓰세요.
            </p>
            {err && REASON[err] ? <p className="warn">{REASON[err]}</p> : null}
            <div className="row">
              {googleReady() ? <GoogleButton /> : null}
              <a className="btn lg ghost" href="/play/demo">
                로그인 없이 해 보기
              </a>
              {fakeLoginOn() ? (
                <a className="btn ghost" href="/api/auth/dev?who=나">
                  (개발용) 그냥 들어가기
                </a>
              ) : null}
            </div>
          </div>
          <ul className="perks">
            <li>
              <span aria-hidden="true">🧩</span>
              <b>블록으로 문제 만들기</b>
              <span>글, 초성, 이모티콘, 보기, 노래를 쌓아 만듭니다</span>
            </li>
            <li>
              <span aria-hidden="true">🔗</span>
              <b>링크로 나눠 주기</b>
              <span>받은 사람은 못 고치고, 고칠 사람만 따로 초대합니다</span>
            </li>
            <li>
              <span aria-hidden="true">✨</span>
              <b>AI로 문제 채우기</b>
              <span>주제만 적으면 문제와 정답을 만들어 줍니다</span>
            </li>
          </ul>
          <LegalLinks />
        </div>
      </main>
    );
  }

  const all = await myLibrary(me.id);
  const templates = all.filter((r) => r.kind === 'template');
  const packs = all.filter((r) => r.kind === 'pack');

  return (
    <main className="page">
      <div className="wrap">
        <div className="top">
          <div className="brand">
            <span aria-hidden="true">🎲</span> 단체 게임 퀴즈
          </div>
          <div className="row who">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {me.avatarUrl ? <img src={me.avatarUrl} alt="" referrerPolicy="no-referrer" /> : null}
            <form action="/api/auth/logout" method="post">
              <button type="submit" className="btn sm text">
                로그아웃
              </button>
            </form>
          </div>
        </div>

        <div className="banner">
          <div className="faces" aria-hidden="true">
            <span>🎲</span>
            <span>🎵</span>
            <span>🏆</span>
          </div>
          <div className="b-txt">
            <h1>{me.name} 님, 오늘은 어떤 게임을 할까요?</h1>
            <p>템플릿을 골라 시작하거나, 빈 문제집에서 바로 만들어 보세요.</p>
            <div className="row">
              <NewPackCard button />
              <a className="btn lg ghost" href="/play/demo">
                바로 해 보기
              </a>
            </div>
          </div>
        </div>

        <section className="sec">
          <div className="sec-head">
            <h2>템플릿으로 시작하기</h2>
            <p>골라서 내용을 확인하고, 마음에 들면 내 문제집으로 만들어 고치세요.</p>
          </div>
          <TemplateGrid mine={templates} />
        </section>

        <section className="sec">
          <div className="sec-head">
            <h2>내 문제집</h2>
            <p>진행할 때 쓰는 문제집입니다. 잘 만든 문제집은 템플릿으로 저장해 두면 다음 모임에 다시 꺼내 쓸 수 있습니다.</p>
          </div>
          <PackList packs={packs} />
        </section>

        <p className="note">{me.email ? <>{me.email}로 로그인했습니다.</> : null}</p>
        <LegalLinks />
      </div>
    </main>
  );
}
