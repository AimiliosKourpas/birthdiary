'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';

// A real on/off switch: screen readers announce "switch, on/off".
function Switch({
  on,
  disabled,
  onClick,
  labelledBy,
  describedBy,
}: {
  on: boolean;
  disabled: boolean;
  onClick: () => void;
  labelledBy: string;
  describedBy: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onClick={onClick}
      disabled={disabled}
      className={`relative h-8 w-14 shrink-0 rounded-full border transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
        on ? 'border-brand bg-brand' : 'border-field bg-sunk'
      }`}
    >
      <span
        aria-hidden="true"
        className={`absolute left-0.5 top-0.5 h-[1.625rem] w-[1.625rem] rounded-full bg-white shadow transition-transform ${
          on ? 'translate-x-6' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

export default function NotificationToggle() {
  // null until we know: never show a guess as if it were the real setting.
  const [enabled, setEnabled] = useState<boolean | null>(null);
  // null while unknown or not available yet: then it is not offered.
  const [early, setEarly] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchSetting = async () => {
      try {
        const res = await fetch('/api/profile/notifications');
        if (!res.ok) throw new Error();

        const settingsData = await res.json();
        setEnabled(settingsData?.notifications_enabled ?? false);
        setEarly(settingsData?.early_reminders ?? null);
      } catch {
        setError('We couldn’t load your notification setting. Please reload the page.');
      } finally {
        setLoading(false);
      }
    };

    fetchSetting();
  }, []);

  // Saves one choice and returns whether it worked.
  const save = async (choice: { enabled: boolean } | { early_reminders: boolean }) => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch('/api/profile/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(choice),
      });

      if (res.ok) return true;

      const data = await res.json().catch(() => null);
      setError(data?.error || 'Failed to update setting');
    } catch {
      setError('Failed to update setting. Please try again.');
    } finally {
      setLoading(false);
    }

    return false;
  };

  const toggle = async () => {
    if (await save({ enabled: !enabled })) setEnabled(!enabled);
  };

  const toggleEarly = async () => {
    if (await save({ early_reminders: !early })) setEarly(!early);
  };

  return (
    <section aria-labelledby="notifications-title" className="bd-card p-6">
      <div className="flex items-center gap-3">
        <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-soft text-brand-ink sm:flex">
          {enabled ? (
            <Bell className="h-5 w-5" aria-hidden="true" />
          ) : (
            <BellOff className="h-5 w-5" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <h2 id="notifications-title" className="text-lg font-bold text-fg">
            Birthday notifications
          </h2>
          <p id="notifications-help" className="text-sm text-body">
            Let BirthDiary help you remember.
          </p>
        </div>

        <Switch
          on={enabled === true}
          disabled={loading || enabled === null}
          onClick={toggle}
          labelledBy="notifications-title"
          describedBy="notifications-help"
        />
      </div>

      <p role="status" className="mt-4 empty:hidden text-sm font-medium text-body">
        {enabled === null ? (
          loading && 'Loading settings...'
        ) : (
          <>
            Notifications are currently{' '}
            <span className={`font-bold ${enabled ? 'text-success' : 'text-danger-ink'}`}>
              {enabled ? 'enabled ✅' : 'disabled ❌'}
            </span>
          </>
        )}
      </p>

      {early !== null && (
        <div className="mt-5 flex items-center gap-3 border-t border-line pt-5">
          <div className="min-w-0 flex-1">
            <h3 id="early-title" className="font-bold text-fg">
              Early reminders
            </h3>
            <p id="early-help" className="text-sm text-body">
              Also email me 3 days before a birthday.
            </p>
          </div>

          <Switch
            on={early}
            disabled={loading}
            onClick={toggleEarly}
            labelledBy="early-title"
            describedBy="early-help"
          />
        </div>
      )}

      <div role="alert" className="empty:hidden">
        {error && <p className="bd-notice bd-notice-error mt-3">{error}</p>}
      </div>
    </section>
  );
}
