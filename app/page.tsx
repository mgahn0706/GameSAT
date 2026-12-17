import { Home } from '@/features/home/home';
import { PublicShell } from '@/features/home/public-shell';

export default function Page() {
  return (
    <PublicShell section="home" fitViewport>
      <Home />
    </PublicShell>
  );
}
