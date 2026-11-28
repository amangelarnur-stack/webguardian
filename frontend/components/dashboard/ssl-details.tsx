'use client';

import React from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  ShieldX,
  Calendar,
  Lock,
  Layers,
} from 'lucide-react';
import { cn, formatDate } from '@/lib/utils';
import type { SSLCertificate } from '@/lib/types';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

interface SSLDetailsProps {
  certificate?: SSLCertificate | null;
  loading?: boolean;
  className?: string;
}

function computeDaysUntilExpiry(validTo?: string, explicitDays?: number): number {
  if (typeof explicitDays === 'number') return explicitDays;
  if (!validTo) return 0;
  const expiryDate = new Date(validTo);
  if (Number.isNaN(expiryDate.getTime())) return 0;
  const diffMs = expiryDate.getTime() - Date.now();
  return Math.ceil(diffMs / (1000 * 60 * 60 * 24));
}

export function SSLDetails({
  certificate,
  loading = false,
  className,
}: SSLDetailsProps) {
  if (loading) {
    return (
      <Card className={cn('border-slate-200 bg-white shadow-xs', className)}>
        <CardHeader>
          <Skeleton className="h-5 w-48" />
          <Skeleton className="h-4 w-64 mt-1" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
          <Skeleton className="h-32 w-full rounded-lg" />
        </CardContent>
      </Card>
    );
  }

  if (!certificate) {
    return (
      <Card className={cn('border-slate-200 bg-white shadow-xs', className)}>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <Lock className="h-6 w-6" />
          </div>
          <h3 className="mt-3 text-sm font-semibold text-slate-900">
            No SSL Certificate Data
          </h3>
          <p className="mt-1 max-w-sm text-xs text-slate-500">
            Run a manual check or wait for the next SSL scan to inspect this domain&apos;s TLS certificate.
          </p>
        </CardContent>
      </Card>
    );
  }

  const daysRemaining = computeDaysUntilExpiry(
    certificate.validTo,
    certificate.daysUntilExpiry
  );

  const expiryTone =
    daysRemaining > 30
      ? {
          bg: 'bg-emerald-50 border-emerald-200 text-emerald-700',
          badge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
          Icon: ShieldCheck,
          statusText: 'Healthy',
        }
      : daysRemaining > 7
      ? {
          bg: 'bg-amber-50 border-amber-200 text-amber-700',
          badge: 'bg-amber-100 text-amber-800 border-amber-200',
          Icon: ShieldAlert,
          statusText: 'Expiring Soon',
        }
      : {
          bg: 'bg-rose-50 border-rose-200 text-rose-700',
          badge: 'bg-rose-100 text-rose-800 border-rose-200',
          Icon: ShieldX,
          statusText: daysRemaining <= 0 ? 'Expired' : 'Critical',
        };

  const StatusIcon = expiryTone.Icon;
  const isValid = certificate.valid && daysRemaining > 0;

  return (
    <Card className={cn('border-slate-200 bg-white shadow-xs', className)}>
      <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Lock className="h-4 w-4 text-blue-600" />
            SSL / TLS Certificate
          </CardTitle>
          <CardDescription className="mt-1 text-xs text-slate-500">
            Certificate authority, validity period, and chain details
          </CardDescription>
        </div>

        <div className="flex items-center gap-2">
          <Badge
            variant="outline"
            className={cn(
              'font-semibold',
              isValid
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-rose-50 text-rose-700 border-rose-200'
            )}
          >
            {isValid ? 'Valid Certificate' : 'Invalid Certificate'}
          </Badge>
          <Badge variant="outline" className={cn('font-semibold', expiryTone.badge)}>
            {expiryTone.statusText}
          </Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Expiry Countdown Banner */}
        <div
          className={cn(
            'flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between',
            expiryTone.bg
          )}
        >
          <div className="flex items-center gap-3">
            <StatusIcon className="h-6 w-6 shrink-0" />
            <div>
              <p className="text-sm font-semibold">
                {daysRemaining > 0
                  ? `${daysRemaining} days until expiration`
                  : `Expired ${Math.abs(daysRemaining)} days ago`}
              </p>
              <p className="text-xs opacity-85">
                Expires on {formatDate(certificate.validTo)}
              </p>
            </div>
          </div>
          {certificate.protocol && (
            <span className="inline-flex w-fit items-center rounded-md bg-white/75 px-2.5 py-1 text-xs font-mono font-semibold text-slate-800">
              {certificate.protocol}
            </span>
          )}
        </div>

        {/* Certificate Metadata */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Subject / Common Name
            </p>
            <p className="text-sm font-semibold text-slate-900 break-all">
              {certificate.subject || '—'}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Issuer
            </p>
            <p className="text-sm font-semibold text-slate-900 break-all">
              {certificate.issuer || '—'}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Valid From
            </p>
            <p className="text-sm font-medium text-slate-800">
              {formatDate(certificate.validFrom)}
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-4 space-y-1">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" />
              Valid Until
            </p>
            <p className="text-sm font-medium text-slate-800">
              {formatDate(certificate.validTo)}
            </p>
          </div>
        </div>

        {/* Certificate Chain */}
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <Layers className="h-4 w-4 text-blue-600" />
            Certificate Chain
          </div>

          {certificate.chain && certificate.chain.length > 0 ? (
            <div className="space-y-2">
              {certificate.chain.map((link, index) => (
                <div
                  key={`${link.subject}-${index}`}
                  className="flex flex-col gap-1 rounded-lg border border-slate-200 bg-white p-3 text-xs sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[11px] font-semibold text-blue-700">
                        {index + 1}
                      </span>
                      <span className="font-semibold text-slate-800 truncate">
                        {link.subject}
                      </span>
                    </div>
                    <p className="mt-0.5 pl-7 text-slate-500 truncate">
                      Issued by: {link.issuer}
                    </p>
                  </div>
                  {link.validTo && (
                    <span className="pl-7 sm:pl-0 text-slate-500 shrink-0">
                      Expires {formatDate(link.validTo)}
                    </span>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/50 p-4 text-xs text-slate-500">
              {certificate.serialNumber ? (
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>Serial Number:</span>
                  <span className="font-mono text-slate-700">
                    {certificate.serialNumber}
                  </span>
                </div>
              ) : (
                'Leaf certificate verified. No intermediate chain entries reported.'
              )}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default SSLDetails;
