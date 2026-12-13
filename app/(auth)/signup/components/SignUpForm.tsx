'use client';

import Link from 'next/link';
import { useState, useTransition } from 'react';
import { UserPlus, Cake, Mail, Lock, UserRound, XCircle } from 'lucide-react';
import { signup } from '@/lib/auth-actions';
import FormWrapper from '@/components/ui/FormWrapper';
import CustomDatePicker from '@/components/ui/DatePicker';
import { formatDateOnly, fromLocalDate } from '@/lib/birthdays';

export function SignUpForm() {
  const [birthdate, setBirthdate] = useState<Date | null>(null);
  const [error, setError] = useState('');
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError('');

    if (!birthdate) {
      setError('Please choose your birth date.');
      return;
    }

    const formData = new FormData(e.currentTarget);

    startTransition(async () => {
      const result = await signup(formData);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <FormWrapper showConfetti>
      <form onSubmit={handleSubmit} method="post" className="bd-card p-6 sm:p-8">
        <div className="mb-7 text-center">
          <div aria-hidden="true" className="mb-3 text-5xl">🎂</div>
          <h1 className="text-3xl font-extrabold tracking-tight text-fg">Create your diary</h1>
          <p className="mt-2 text-base text-body">
            Start remembering the people you love.
          </p>
        </div>

        <div className="grid gap-5">
          <div>
            <label htmlFor="full_name" className="bd-label">
              <UserRound className="h-4 w-4 text-brand-ink" aria-hidden="true" />
              Full name
            </label>
            <input
              name="full_name"
              id="full_name"
              autoComplete="name"
              placeholder="Max Robinson"
              required
              className="bd-input"
            />
          </div>

          <div>
            <label htmlFor="email" className="bd-label">
              <Mail className="h-4 w-4 text-brand-ink" aria-hidden="true" />
              Email
            </label>
            <input
              name="email"
              id="email"
              type="email"
              autoComplete="email"
              placeholder="m@example.com"
              required
              className="bd-input"
            />
          </div>

          <div>
            <span id="signup-birthdate-label" className="bd-label">
              <Cake className="h-4 w-4 text-brand-ink" aria-hidden="true" />
              Birthdate
            </span>

            <CustomDatePicker
              name="birthdate_picker"
              selectedDate={birthdate}
              onChange={setBirthdate}
              labelId="signup-birthdate-label"
              required
            />

            <input
              type="hidden"
              name="birthdate"
              value={birthdate ? formatDateOnly(fromLocalDate(birthdate)) : ''}
            />
          </div>

          <div>
            <label htmlFor="password" className="bd-label">
              <Lock className="h-4 w-4 text-brand-ink" aria-hidden="true" />
              Password
            </label>
            <input
              name="password"
              id="password"
              type="password"
              autoComplete="new-password"
              required
              className="bd-input"
            />
          </div>

          <div role="alert" className="empty:hidden">
            {error && (
              <p className="bd-notice bd-notice-error flex items-center gap-2">
                <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {error}
              </p>
            )}
          </div>

          <button type="submit" disabled={isPending} className="bd-btn bd-btn-primary min-h-12 w-full">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {isPending ? 'Creating your diary...' : 'Create account'}
          </button>
        </div>

        <p className="mt-7 text-center text-sm text-body">
          Already have an account?{' '}
          <Link href="/login" className="bd-link">
            Sign in
          </Link>
        </p>
      </form>
    </FormWrapper>
  );
}
