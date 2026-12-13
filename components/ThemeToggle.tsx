'use client';

import { useEffect, useState } from 'react';
import { Monitor, Moon, Sun } from 'lucide-react';
import {
  applyTheme,
  readThemeChoice,
  saveThemeChoice,
  THEME_STORAGE_KEY,
  type ThemeChoice,
} from '@/lib/theme';

const OPTIONS: { value: ThemeChoice; label: string; Icon: typeof Sun }[] = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'system', label: 'System', Icon: Monitor },
  { value: 'dark', label: 'Dark', Icon: Moon },
];

/**
 * Light / System / Dark switch. "System" follows the device setting and
 * is the default; a manual choice is remembered on this device.
 */
export default function ThemeToggle({ showLabels = false }: { showLabels?: boolean }) {
  // null until mounted: the server cannot know the saved choice, so no
  // option is marked as selected in the server-rendered HTML.
  const [choice, setChoice] = useState<ThemeChoice | null>(null);

  useEffect(() => {
    setChoice(readThemeChoice());

    // Follow the device when it switches between light and dark.
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onDeviceChange = () => applyTheme(readThemeChoice());
    media.addEventListener('change', onDeviceChange);

    // Keep several toggles (and other tabs) in step with each other.
    const onStorage = (event: StorageEvent) => {
      if (event.key !== null && event.key !== THEME_STORAGE_KEY) return;
      const next = readThemeChoice();
      setChoice(next);
      applyTheme(next);
    };
    const onLocalChange = () => setChoice(readThemeChoice());
    window.addEventListener('storage', onStorage);
    window.addEventListener('bd-theme-change', onLocalChange);

    return () => {
      media.removeEventListener('change', onDeviceChange);
      window.removeEventListener('storage', onStorage);
      window.removeEventListener('bd-theme-change', onLocalChange);
    };
  }, []);

  function select(next: ThemeChoice) {
    saveThemeChoice(next);
    applyTheme(next);
    setChoice(next);
    window.dispatchEvent(new Event('bd-theme-change'));
  }

  // Radio-group keyboard pattern: one Tab stop, arrow keys move the choice.
  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    const step =
      event.key === 'ArrowRight' || event.key === 'ArrowDown'
        ? 1
        : event.key === 'ArrowLeft' || event.key === 'ArrowUp'
          ? -1
          : 0;
    if (step === 0) return;

    event.preventDefault();
    const current = OPTIONS.findIndex((option) => option.value === (choice ?? 'system'));
    const next = (current + step + OPTIONS.length) % OPTIONS.length;
    select(OPTIONS[next].value);
    event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]')[next]?.focus();
  }

  return (
    <div
      role="radiogroup"
      onKeyDown={onKeyDown}
      aria-label="Theme"
      className="inline-flex items-center gap-1 rounded-full border border-line bg-surface p-1"
    >
      {OPTIONS.map(({ value, label, Icon }) => {
        const selected = choice === value;

        return (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={value === (choice ?? 'system') ? 0 : -1}
            aria-label={showLabels ? undefined : `${label} theme`}
            title={`${label} theme`}
            onClick={() => select(value)}
            className={`inline-flex h-9 items-center justify-center gap-2 rounded-full text-sm font-semibold transition-colors ${
              showLabels ? 'px-3.5' : 'w-9'
            } ${selected ? 'bg-brand text-on-brand' : 'text-muted hover:bg-soft hover:text-fg'}`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {showLabels && <span>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}
