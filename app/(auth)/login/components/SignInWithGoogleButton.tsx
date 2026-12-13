'use client';

import React from 'react';
import { signInWithGoogle } from '@/lib/auth-actions';

function GoogleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.5 5.5 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.7z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.2v3.1A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.3 14.3a7.200 7.200 0 0 1 0-4.600V6.600H1.200a12 12 0 0 0 0 10.800l4.100-3.100z"
      />
      <path
        fill="#EA4335"
        d="M12 4.800c1.800 0 3.300.600 4.600 1.800l3.400-3.400A11.500 11.500 0 0 0 12 0 12 12 0 0 0 1.200 6.600l4.100 3.100c.900-2.900 3.600-4.900 6.700-4.900z"
      />
    </svg>
  );
}

const SignInWithGoogleButton = () => {
  return (
    <button
      type="button"
      onClick={() => signInWithGoogle()}
      className="bd-btn min-h-12 w-full border border-line-strong bg-surface text-fg hover:bg-soft"
    >
      <GoogleLogo />
      <span>Continue with Google</span>
    </button>
  );
};

export default SignInWithGoogleButton;
