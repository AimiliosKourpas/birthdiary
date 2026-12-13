'use client';

import { useState } from 'react';
import { CheckCircle, XCircle, UserPlus, ArrowLeft, Cake, Heart } from 'lucide-react';
import Link from 'next/link';
import FormWrapper from '@/components/ui/FormWrapper';
import CustomDatePicker from '@/components/ui/DatePicker';
import { formatDateOnly, fromLocalDate } from '@/lib/birthdays';

export default function AddFriendForm() {
  const [name, setName] = useState('');
  const [birthday, setBirthday] = useState<Date | null>(null);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setSuccess(false);

    if (!birthday) {
      setError('Please choose a birth date.');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch('/api/friends/add', {
        method: 'POST',
        body: JSON.stringify({
          name,
          birthday: formatDateOnly(fromLocalDate(birthday)),
        }),
        headers: { 'Content-Type': 'application/json' },
      });

      const result = await res.json().catch(() => null);

      if (res.ok) {
        setSuccess(true);
        setName('');
        setBirthday(null);
      } else {
        setError(result?.error || 'Something went wrong');
      }
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <FormWrapper showConfetti>
      <div className="bd-card overflow-hidden">
        <div className="relative border-b border-line bg-soft px-6 py-7">
          <Link
            href="/"
            className="bd-btn bd-btn-secondary relative mb-6 min-h-9 px-4 py-1.5"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to diary
          </Link>

          <div className="relative text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-surface text-brand-ink shadow-sm">
              <Cake className="h-7 w-7" aria-hidden="true" />
            </div>

            <h1 className="text-2xl font-extrabold tracking-tight text-fg sm:text-3xl">
              Add someone special
            </h1>

            <p className="mx-auto mt-2 max-w-sm text-base leading-7 text-body">
              Save their birthday here and keep their special day close.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-7">
          <div>
            <label htmlFor="friend-name" className="bd-label">
              Friend’s name
            </label>
            <input
              id="friend-name"
              type="text"
              placeholder="e.g. Alice Johnson"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="bd-input"
            />
          </div>

          <div>
            <span id="friend-birthday-label" className="bd-label">
              Date of birth
            </span>
            <CustomDatePicker
              name="birthday"
              selectedDate={birthday}
              onChange={setBirthday}
              labelId="friend-birthday-label"
              required
            />
          </div>

          <button type="submit" disabled={loading} className="bd-btn bd-btn-primary min-h-12 w-full">
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            {loading ? 'Adding...' : 'Add to my diary'}
          </button>

          <div role="status" aria-live="polite" className="empty:hidden">
            {success && (
              <p className="bd-notice bd-notice-success flex flex-wrap items-center gap-2">
                <CheckCircle className="h-4 w-4" aria-hidden="true" />
                Added beautifully.
                <Link href="/" className="bd-link">
                  See your diary
                </Link>
              </p>
            )}
          </div>

          <div role="alert" className="empty:hidden">
            {error && (
              <p className="bd-notice bd-notice-error flex items-center gap-2">
                <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                {error}
              </p>
            )}
          </div>

          <p className="flex items-center justify-center gap-2 text-xs font-medium text-muted">
            <Heart className="h-3.5 w-3.5 fill-current text-berry" aria-hidden="true" />
            Birthdays feel better when remembered.
          </p>
        </form>
      </div>
    </FormWrapper>
  );
}
