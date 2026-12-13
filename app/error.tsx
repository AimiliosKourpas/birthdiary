'use client';

import { useEffect } from 'react';
import FormWrapper from '@/components/ui/FormWrapper';

// Shown when a page crashes. (app/error/page.tsx is a different thing: the
// page people land on when a login link is invalid.)
export default function PageError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <FormWrapper>
      <div role="alert" className="bd-card p-8 text-center">
        <div aria-hidden="true" className="mb-3 text-5xl">🎈</div>
        <h1 className="text-2xl font-extrabold tracking-tight text-fg">
          Oops! Something went wrong
        </h1>
        <p className="mt-3 text-base leading-7 text-body">
          Your birthdays are safe. Please try again in a moment.
        </p>
        <button type="button" onClick={reset} className="bd-btn bd-btn-primary mt-6 px-6">
          Try again
        </button>
      </div>
    </FormWrapper>
  );
}
