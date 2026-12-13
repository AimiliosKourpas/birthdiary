'use client';

import { useState, useTransition } from 'react';
import Link from 'next/link';
import { Lock, LogIn, Mail, XCircle } from 'lucide-react';

import { login } from '@/lib/auth-actions';
import SignInWithGoogleButton from './SignInWithGoogleButton';
import FormWrapper from '@/components/ui/FormWrapper';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    startTransition(async () => {
      const formData = new FormData();
      formData.set('email', email);
      formData.set('password', password);

      const result = await login(formData);

      if (result?.error) {
        setError(result.error);
        setPassword('');
      }
    });
  }

  return (
    <FormWrapper showConfetti>
      {/* method="post" matters before the page becomes interactive: a plain
          browser submit would otherwise put the password in the address bar. */}
      <form onSubmit={handleSubmit} method="post" className="bd-card p-6 sm:p-8">
        <div className="mb-7 text-center">
          <div aria-hidden="true" className="mb-3 text-5xl">🎂</div>

          <h1 className="text-3xl font-extrabold tracking-tight text-fg">Welcome back</h1>

          <p className="mt-2 text-base text-body">
            Come back to the birthdays you care about.
          </p>
        </div>

        <div className="grid gap-5">
          <div>
            <label htmlFor="email" className="bd-label">
              <Mail className="h-4 w-4 text-brand-ink" aria-hidden="true" />
              Email
            </label>

            <input
              id="email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="m@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="bd-input"
            />
          </div>

          <div>
            <label htmlFor="password" className="bd-label">
              <Lock className="h-4 w-4 text-brand-ink" aria-hidden="true" />
              Password
            </label>

            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'login-error' : undefined}
              className="bd-input"
            />
          </div>

          <div role="alert" className="empty:hidden">
            {error && (
              <p id="login-error" className="bd-notice bd-notice-error flex items-center gap-2">
                <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {error}
              </p>
            )}
          </div>

          <button type="submit" disabled={isPending} className="bd-btn bd-btn-primary min-h-12 w-full">
            <LogIn className="h-4 w-4" aria-hidden="true" />
            {isPending ? 'Logging in...' : 'Login'}
          </button>

          <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wide text-muted">
            <span className="h-px flex-1 bg-line" />
            or
            <span className="h-px flex-1 bg-line" />
          </div>

          <SignInWithGoogleButton />
        </div>

        <p className="mt-7 text-center text-sm text-body">
          New here?{' '}
          <Link href="/signup" className="bd-link">
            Create your birthday diary
          </Link>
        </p>
      </form>
    </FormWrapper>
  );
}
