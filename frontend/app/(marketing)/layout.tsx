import type { ReactNode } from 'react';
import { MarketingFooter } from '../../components/layout/marketing-footer';
import { MarketingHeader } from '../../components/layout/marketing-header';

interface MarketingLayoutProps {
  children: ReactNode;
}

export default function MarketingLayout({ children }: MarketingLayoutProps) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-slate-900 antialiased">
      <MarketingHeader />
      <main className="flex-1">{children}</main>
      <MarketingFooter />
    </div>
  );
}
