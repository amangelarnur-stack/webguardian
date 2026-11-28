'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { AlertCircle, CheckCircle2, Loader2, Mail, RefreshCw } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';

type VerifyState = 'loading' | 'success' | 'error' | 'already_verified';

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div className="text-center text-sm text-slate-600">Loading...</div>}>
      <VerifyEmailContent />
    </Suspense>
  );
}

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get('token');
  const { user, isAuthenticated, refreshUser } = useAuth();

  const [state, setState] = useState<VerifyState>(token ? 'loading' : 'error');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [resending, setResending] = useState(false);
  const [resendSuccess, setResendSuccess] = useState(false);

  useEffect(() => {
    if (!token) {
      setState('error');
      setErrorMessage('No verification token provided. Please check your email for the verification link.');
      return;
    }

    async function verifyToken() {
      try {
        await api.post<{ message: string }>('/auth/verify-email', { token }, { skipAuth: true });
        setState('success');
        // Refresh user data to reflect verified status
        await refreshUser();
      } catch (error) {
        if (ApiError.isApiError(error)) {
          if (error.message?.includes('already verified')) {
            setState('already_verified');
          } else {
            setState('error');
            setErrorMessage(error.message || 'Verification failed. The link may have expired.');
          }
        } else {
          setState('error');
          setErrorMessage('Unable to verify your email right now. Please try again.');
        }
      }
    }

    void verifyToken();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  async function handleResend() {
    setResending(true);
    setResendSuccess(false);
    try {
      await api.post<{ message: string }>('/auth/resend-verification');
      setResendSuccess(true);
    } catch {
      // Silently fail — user might not be logged in
    } finally {
      setResending(false);
    }
  }

  if (state === 'loading') {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 text-blue-600">
          <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Verifying your email</h1>
        <p className="mt-2 text-sm text-slate-600">Please wait while we verify your email address...</p>
      </div>
    );
  }

  if (state === 'success' || state === 'already_verified') {
    return (
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          {state === 'already_verified' ? 'Already verified' : 'Email verified!'}
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          {state === 'already_verified'
            ? 'Your email address has already been verified.'
            : 'Your email address has been successfully verified. You now have full access to WebGuardian.'}
        </p>

        <div className="mt-6 space-y-3">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700"
            >
              Go to Dashboard
            </Link>
          ) : (
            <Link
              href="/login"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700"
            >
              Sign in to your account
            </Link>
          )}
        </div>
      </div>
    );
  }

  // Error state
  return (
    <div className="text-center">
      <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200">
        <AlertCircle className="h-6 w-6" aria-hidden="true" />
      </div>
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">Verification failed</h1>
      <p className="mt-2 text-sm text-slate-600">{errorMessage}</p>

      <div className="mt-6 space-y-3">
        {isAuthenticated && user && (
          <>
            {resendSuccess ? (
              <div className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-700">
                <Mail className="h-4 w-4" aria-hidden="true" />
                Verification email sent! Check your inbox.
              </div>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                disabled={resending}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"
              >
                {resending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Sending...
                  </>
                ) : (
                  <>
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Resend verification email
                  </>
                )}
              </button>
            )}
          </>
        )}

        <Link
          href={isAuthenticated ? '/dashboard' : '/login'}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition-colors hover:bg-blue-700"
        >
          {isAuthenticated ? 'Go to Dashboard' : 'Sign in'}
        </Link>
      </div>
    </div>
  );
}
