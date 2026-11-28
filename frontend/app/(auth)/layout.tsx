'use client';

import { useEffect } from 'react';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Shield } from 'lucide-react';
import { useAuth } from '@/lib/auth';

interface AuthLayoutProps {
  children: ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();

  // Redirect authenticated users away from auth pages (except verify-email)
  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      // Allow verify-email page even when authenticated
      if (typeof window !== 'undefined' && window.location.pathname.includes('verify-email')) {
        return;
      }
      router.replace('/dashboard');
    }
  }, [isLoading, isAuthenticated, router]);

  return (
    <div
      className="relative flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4 py-12 text-slate-900 antialiased"
      style={{
        backgroundImage:
          'radial-gradient(circle at 1px 1px, rgba(148, 163, 184, 0.25) 1px, transparent 0)',
        backgroundSize: '24px 24px',
      }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-96 bg-gradient-to-b from-blue-50/90 via-blue-50/30 to-transparent"
      />

      <div className="mb-8">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 text-slate-900 transition-opacity hover:opacity-90"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md shadow-blue-600/25 transition-transform duration-200 group-hover:scale-105">
            <Shield className="h-5 w-5" aria-hidden="true" />
          </span>
          <span className="text-xl font-semibold tracking-tight">WebGuardian</span>
        </Link>
      </div>

      <div className="w-full max-w-md rounded-2xl border border-slate-200/90 bg-white p-8 shadow-xl shadow-slate-200/60">
        {children}
      </div>

      <p className="mt-8 text-center text-xs text-slate-500">
        Protected by TLS encryption &middot;{' '}
        <Link href="/about#values" className="hover:text-slate-700 hover:underline">
          Security &amp; Privacy
        </Link>
      </p>
    </div>
  );
}
