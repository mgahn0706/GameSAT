import type { ReactNode } from 'react';
import { SiteHeader, type SiteSection } from './site-header';

export function PublicShell({ section, children, fitViewport = false }: { section: SiteSection; fitViewport?: boolean; children: ReactNode }) {
  return (
    <div data-fit={fitViewport} className="data-[fit=true]:grid data-[fit=true]:grid-cols-1 data-[fit=true]:h-dvh data-[fit=true]:grid-rows-[auto_minmax(0,1fr)] data-[fit=true]:overflow-clip [--foreground:#111] [--primary:#111] [--secondary:#ebebeb] [--muted:#f8f8f8] [--muted-foreground:#565656] [--accent:#f2f2f2] [--border:#d4d4d4] [--ring:#111] bg-white text-foreground [&_*]:rounded-none! [&_[data-slot=button]]:shadow-none">
      <SiteHeader section={section} />
      <main>{children}</main>
    </div>
  );
}
