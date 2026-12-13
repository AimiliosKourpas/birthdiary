'use client';

import Link from 'next/link';
import { ArrowRight, BookHeart, Heart } from 'lucide-react';

export default function AuthButtons({
  isLoggedIn,
}: {
  isLoggedIn: boolean;
}) {
  if (isLoggedIn) {
    return (
      <div className="flex justify-center">
        <Link href="/" className="bd-btn bd-btn-primary px-6">
          <BookHeart className="h-4 w-4" aria-hidden="true" />
          Open my diary
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-stretch gap-3 sm:flex-row sm:items-center sm:justify-center">
      <Link href="/signup" className="bd-btn bd-btn-primary px-6">
        <Heart className="h-4 w-4 fill-current" aria-hidden="true" />
        Create your diary
      </Link>

      <Link href="/login" className="bd-btn bd-btn-secondary px-6">
        Sign in
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
