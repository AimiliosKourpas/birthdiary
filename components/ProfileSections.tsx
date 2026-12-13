import Link from 'next/link';
import { Palette, Trash2 } from 'lucide-react';
import ThemeToggle from './ThemeToggle';

export function AppearanceSettings() {
  return (
    <section aria-labelledby="appearance-title" className="bd-card p-6">
      <div className="mb-4 flex items-center gap-3">
        <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full bg-soft text-brand-ink sm:flex">
          <Palette className="h-5 w-5" aria-hidden="true" />
        </div>

        <div>
          <h2 id="appearance-title" className="text-lg font-bold text-fg">
            Appearance
          </h2>
          <p className="text-sm text-body">
            System follows your device’s light or dark setting.
          </p>
        </div>
      </div>

      <ThemeToggle showLabels />
    </section>
  );
}

export function DangerZone() {
  return (
    <section aria-labelledby="danger-title" className="bd-card p-6">
      <h2 id="danger-title" className="text-lg font-bold text-fg">
        Delete account
      </h2>
      <p className="mt-1 text-sm leading-6 text-body">
        Permanently removes your account and every birthday you saved.
      </p>

      <Link href="/profile/delete" className="bd-btn bd-btn-danger-soft mt-4">
        <Trash2 className="h-4 w-4" aria-hidden="true" />
        Delete account
      </Link>
    </section>
  );
}
