'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Shield } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { DashboardLayout } from '@/components/layout/dashboard-layout';
import { Skeleton } from '@/components/ui/skeleton';

export default function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { user, isLoading, isAuthenticated } = useAuth();

  const authenticated = isAuthenticated ?? Boolean(user);

  useEffect(() => {
    if (!isLoading && !authenticated) {
      router.replace('/login');
    }
  }, [isLoading, authenticated, router]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-slate-50 px-4">
        <div className="flex flex-col items-center space-y-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-600 text-white shadow-md animate-pulse">
            <Shield className="h-6 w-6" />
          </div>
          <div className="space-y-2 text-center">
            <Skeleton className="mx-auto h-4 w-40" />
            <Skeleton className="mx-auto h-3 w-28" />
          </div>
        </div>
      </div>
    );
  }

  if (!authenticated) {
    return null;
  }

  return <DashboardLayout>{children}</DashboardLayout>;
}
