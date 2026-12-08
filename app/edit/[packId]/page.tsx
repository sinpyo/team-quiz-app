import { notFound, redirect } from 'next/navigation';

import { Editor } from '@/components/editor/Editor';
import { currentUserId } from '@/lib/auth';
import { withCheers } from '@/lib/cheers';
import { packForEdit } from '@/lib/perm';
import { loginHref } from '@/lib/site';
// 순서가 중요합니다: 공통 부품(ui.css) 다음에 이 화면만의 배치(editor.css)
import '../../ui.css';
import '../../editor.css';

export const dynamic = 'force-dynamic';

type Props = { params: Promise<{ packId: string }> };

export const metadata = { title: '문제 고치기 | 단체 게임 퀴즈' };

/* 문제집도 템플릿도 여기서 고칩니다. 고칠 수 있는 사람에게만 열립니다.
   보기 권한만 있는 사람이 주소를 직접 쳐도 여기서 막힙니다 — 화면이 아니라 서버가 막습니다. */
export default async function EditPage({ params }: Props) {
  const { packId } = await params;
  const me = await currentUserId();
  if (!me) redirect(loginHref('/edit/' + packId));

  const pack = await packForEdit(me, packId);
  if (!pack) notFound();

  return (
    <Editor
      packId={pack.id}
      title={pack.title}
      initial={withCheers(pack.data)}
      initialUpdatedAt={pack.updatedAt.toISOString()}
      viewToken={pack.viewToken}
      mine={pack.ownerId === me}
      kind={pack.kind}
    />
  );
}
