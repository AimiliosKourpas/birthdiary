'use client';

import { useEffect, useRef } from 'react';
import { X } from 'lucide-react';

export default function InstallInstructions({ onClose }: { onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null);

  // Move keyboard focus into the dialog, close on Escape, and give focus
  // back to whatever opened it afterwards.
  useEffect(() => {
    const previouslyFocused = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };

    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      previouslyFocused?.focus?.();
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-overlay p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="install-title"
        className="bd-card relative w-full max-w-sm p-6 text-center shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <button
          ref={closeRef}
          onClick={onClose}
          type="button"
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-soft hover:text-fg"
          aria-label="Close"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <h2 id="install-title" className="mb-4 text-xl font-extrabold text-fg">
          <span aria-hidden="true">📲 </span>Install as App
        </h2>

        <div className="space-y-4 text-sm leading-6 text-body">
          <div>
            <strong className="mb-1 block text-brand-ink">For iOS (Safari):</strong>
            <p>
              Tap the <span className="font-bold text-fg">Share</span> button
              <br />→ then choose{' '}
              <span className="font-bold text-fg">&ldquo;Add to Home Screen&rdquo;</span>.
            </p>
          </div>

          <div className="border-t border-line pt-4">
            <strong className="mb-1 block text-brand-ink">For Android (Chrome):</strong>
            <p>
              Tap the <span className="font-bold text-fg">3-dot menu</span> top-right
              <br />→ then choose{' '}
              <span className="font-bold text-fg">&ldquo;Install App&rdquo;</span>.
            </p>
          </div>
        </div>

        <button onClick={onClose} type="button" className="bd-btn bd-btn-primary mt-6 px-6">
          Got it!
        </button>
      </div>
    </div>
  );
}
