'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';

export default function CookieConsentBanner() {
  const [hasMounted, setHasMounted] = useState(false);
  const [showBanner, setShowBanner] = useState(false);

  useEffect(() => {
    setHasMounted(true);

    const consent = localStorage.getItem('cookieConsent');
    if (!consent) {
      setShowBanner(true);
    }
  }, []);

  const handleConsent = (accepted: boolean) => {
    localStorage.setItem('cookieConsent', JSON.stringify({ accepted }));
    setShowBanner(false);
  };

  if (!hasMounted || !showBanner) return null;

  return (
    <section
      aria-label="Cookie preferences"
      className="fixed inset-x-0 bottom-0 z-40 p-3 sm:p-4"
    >
      <div className="bd-card mx-auto flex max-w-2xl flex-col gap-3 p-4 shadow-lg sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:p-5">
        <p className="text-sm leading-6 text-body">
          <span aria-hidden="true">🍪 </span>
          We use cookies to enhance your experience. You can accept or reject.{' '}
          <Link href="/privacy" className="bd-link">
            Privacy policy
          </Link>
        </p>

        <div className="flex shrink-0 gap-2">
          <button
            onClick={() => handleConsent(false)}
            type="button"
            className="bd-btn bd-btn-secondary flex-1 sm:flex-none"
          >
            Reject
          </button>
          <button
            onClick={() => handleConsent(true)}
            type="button"
            className="bd-btn bd-btn-primary flex-1 sm:flex-none"
          >
            Accept
          </button>
        </div>
      </div>
    </section>
  );
}
