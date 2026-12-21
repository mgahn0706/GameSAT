import { pageMetadata } from '@/app/site';
import { Home } from '@/features/home/home';
import { PublicShell } from '@/features/home/public-shell';

export const metadata = pageMetadata(
  '/',
  'GameSAT · 고인물능력시험',
  '포켓몬스터, 리그오브레전드, 카트라이더부터 K-POP과 MCU까지 좋아하는 주제로 온라인 모의고사를 풀고 성적표를 확인하세요.',
);

export default function Page() {
  return (
    <PublicShell section="home" fitViewport>
      <Home />
    </PublicShell>
  );
}
