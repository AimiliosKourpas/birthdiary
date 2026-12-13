'use client';

import { useEffect, useRef, useState } from 'react';
import { Bell, CheckCircle } from 'lucide-react';
import { useAuth } from './AuthContext';

/**
 * Asks people who have never chosen whether they want birthday reminders.
 * Nothing is switched on unless they press the button. "Not now" is
 * remembered on this device only and saves no choice.
 */
export default function ReminderPrompt() {
  const { user } = useAuth();
  const [state, setState] = useState<'hidden' | 'asking' | 'saving' | 'done'>('hidden');
  const [error, setError] = useState(false);
  const doneRef = useRef<HTMLParagraphElement>(null);

  const userId = user?.id;
  const dismissedKey = `reminderPromptDismissed:${userId}`;

  useEffect(() => {
    if (!userId) return;

    let cancelled = false;

    (async () => {
      try {
        if (localStorage.getItem(`reminderPromptDismissed:${userId}`)) return;
      } catch {
        // Storage blocked: still worth asking.
      }

      try {
        const res = await fetch('/api/profile/notifications');
        if (!res.ok) return;

        const settings = await res.json();
        if (!cancelled && settings.configured === false) setState('asking');
      } catch {
        // Only a suggestion: if the choice can't be read, don't ask.
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [userId]);

  // The button that had focus is gone: move focus to the confirmation.
  useEffect(() => {
    if (state === 'done') doneRef.current?.focus();
  }, [state]);

  async function enable() {
    setState('saving');
    setError(false);

    try {
      const res = await fetch('/api/profile/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: true }),
      });
      if (!res.ok) throw new Error();
      setState('done');
    } catch {
      setState('asking');
      setError(true);
    }
  }

  function dismiss() {
    try {
      localStorage.setItem(dismissedKey, '1');
    } catch {
      // Storage blocked: it simply asks again next time.
    }
    setState('hidden');
  }

  if (state === 'hidden') return null;

  if (state === 'done') {
    return (
      <p
        ref={doneRef}
        tabIndex={-1}
        role="status"
        className="bd-notice bd-notice-success flex items-center gap-2"
      >
        <CheckCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
        Birthday reminders are on. You can change this in your profile.
      </p>
    );
  }

  return (
    <section
      aria-labelledby="reminder-prompt-title"
      className="bd-card flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:px-5"
    >
      <div className="flex items-start gap-3">
        <Bell className="mt-0.5 h-5 w-5 shrink-0 text-brand-ink" aria-hidden="true" />
        <div>
          <h2 id="reminder-prompt-title" className="font-bold text-fg">
            Enable birthday reminders?
          </h2>
          <p className="text-sm text-body">Get an email on the day, so you never miss one.</p>
          <div role="alert" className="empty:hidden">
            {error && (
              <p className="mt-1 text-sm font-semibold text-danger-ink">
                That didn’t work. Please try again.
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="flex shrink-0 gap-2">
        <button type="button" onClick={dismiss} className="bd-btn bd-btn-ghost flex-1 sm:flex-none">
          Not now
        </button>
        <button
          type="button"
          onClick={enable}
          disabled={state === 'saving'}
          className="bd-btn bd-btn-primary flex-1 sm:flex-none"
        >
          {state === 'saving' ? 'Turning on...' : 'Enable'}
        </button>
      </div>
    </section>
  );
}
