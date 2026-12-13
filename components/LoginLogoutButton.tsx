'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { LogIn, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { signout } from '@/lib/auth-actions';
import { useAuth } from './AuthContext';

const LoginLogoutButton = ({ fullWidth = false }: { fullWidth?: boolean }) => {
  const { user, loading } = useAuth();
  const [loggingOut, setLoggingOut] = useState(false);
  const router = useRouter();

  // Until the session check finishes we do not know which button is right.
  if (loading) {
    return null;
  }

  const width = fullWidth ? 'w-full' : '';

  const handleLogout = async () => {
    setLoggingOut(true);
    await signout();
    router.push('/login');
  };

  if (user) {
    return (
      <button
        onClick={handleLogout}
        disabled={loggingOut}
        type="button"
        className={`bd-btn bd-btn-secondary ${width}`}
      >
        <LogOut className="h-4 w-4" aria-hidden="true" />
        {loggingOut ? 'Logging out...' : 'Logout'}
      </button>
    );
  }

  return (
    <Link href="/login" className={`bd-btn bd-btn-primary ${width}`}>
      <LogIn className="h-4 w-4" aria-hidden="true" />
      Login
    </Link>
  );
};

export default LoginLogoutButton;
