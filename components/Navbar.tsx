'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Menu, X, Search, Download } from 'lucide-react';
import LoginLogoutButton from './LoginLogoutButton';
import ProfileSearch from './ProfileSearch';
import { usePathname } from 'next/navigation';
import InstallInstructions from './InstallInstructions';
import ThemeToggle from './ThemeToggle';
import { useAuth } from './AuthContext';

const PUBLIC_LINKS = [{ href: '/about', label: 'About' }];

const SIGNED_IN_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/add-friend', label: 'Add Birthday' },
  { href: '/profile', label: 'Profile' },
  { href: '/about', label: 'About' },
];

export default function Navbar() {
  const [isOpen, setIsOpen] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);
  const [showInstallPopup, setShowInstallPopup] = useState(false);

  const pathname = usePathname();
  const { user, loading } = useAuth();
  const isHome = pathname === '/';

  // Pages that need an account are only offered to signed-in users.
  // While the session is still being checked, show the public links.
  const signedIn = !loading && !!user;
  const navLinks = signedIn ? SIGNED_IN_LINKS : PUBLIC_LINKS;

  useEffect(() => {
    setHasMounted(true);
    setIsMobile(/iPhone|iPad|iPod|Android/i.test(navigator.userAgent));
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
    setIsOpen(false);
    setShowSearch(false);
  }, [pathname]);

  // Escape closes whichever panel is open.
  useEffect(() => {
    if (!isOpen && !showSearch) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        setShowSearch(false);
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [isOpen, showSearch]);

  const brand = (
    <>
      <span aria-hidden="true" className="text-2xl leading-none">
        🎉
      </span>
      <span>BirthDiary</span>
    </>
  );

  const brandClass =
    'flex items-center gap-2 text-xl font-extrabold tracking-tight text-brand-ink';

  return (
    <>
      <header className="sticky top-0 z-50 border-b border-line bg-page/85 backdrop-blur-xl">
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-screen-xl items-center justify-between gap-3 px-4 sm:px-6">
          {isHome ? (
            <div className={`${brandClass} select-none`}>{brand}</div>
          ) : (
            <Link href="/" className={brandClass}>
              {brand}
            </Link>
          )}

          {/* Desktop links */}
          <div className="hidden items-center gap-1 md:flex">
            {navLinks.map(({ href, label }) => {
              const active = pathname === href;

              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors ${
                    active ? 'bg-soft text-brand-ink' : 'text-body hover:bg-soft hover:text-fg'
                  }`}
                >
                  {label}
                </Link>
              );
            })}
          </div>

          {/* Desktop actions */}
          <div className="hidden items-center gap-2 md:flex">
            {signedIn && (
              <div className="relative">
                <button
                  onClick={() => setShowSearch((prev) => !prev)}
                  className="bd-icon-btn h-10 w-10"
                  aria-label="Find people on BirthDiary"
                  aria-expanded={showSearch}
                  type="button"
                >
                  <Search className="h-5 w-5" aria-hidden="true" />
                </button>

                {showSearch && (
                  <div className="absolute right-0 top-12 z-50 w-80">
                    <ProfileSearch autoFocus />
                  </div>
                )}
              </div>
            )}

            <ThemeToggle />
            <LoginLogoutButton />
          </div>

          {/* Mobile actions */}
          <div className="flex items-center gap-2 md:hidden">
            {signedIn && (
              <button
                onClick={() => {
                  setShowSearch((prev) => !prev);
                  setIsOpen(false);
                }}
                className="bd-icon-btn"
                aria-label="Find people on BirthDiary"
                aria-expanded={showSearch}
                type="button"
              >
                <Search className="h-5 w-5" aria-hidden="true" />
              </button>
            )}

            <button
              onClick={() => {
                setIsOpen((prev) => !prev);
                setShowSearch(false);
              }}
              className="bd-icon-btn"
              aria-label={isOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={isOpen}
              aria-controls="mobile-menu"
              type="button"
            >
              {isOpen ? (
                <X className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Menu className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
        </nav>

        {isOpen && (
          <div
            id="mobile-menu"
            className="border-t border-line bg-surface px-4 pb-5 pt-3 shadow-lg md:hidden"
          >
            <div className="flex flex-col gap-1">
              {navLinks.map(({ href, label }) => {
                const active = pathname === href;

                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={active ? 'page' : undefined}
                    className={`rounded-2xl px-4 py-3 text-base font-semibold transition-colors ${
                      active ? 'bg-soft text-brand-ink' : 'text-body hover:bg-soft'
                    }`}
                    onClick={() => setIsOpen(false)}
                  >
                    {label}
                  </Link>
                );
              })}

              {hasMounted && isMobile && (
                <button
                  onClick={() => {
                    setShowInstallPopup(true);
                    setIsOpen(false);
                  }}
                  className="flex items-center gap-2 rounded-2xl px-4 py-3 text-left text-base font-semibold text-body hover:bg-soft"
                  type="button"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  Install App
                </button>
              )}

              <div className="mt-3 flex items-center justify-between gap-3 border-t border-line px-1 pt-4">
                <span className="text-sm font-semibold text-muted">Theme</span>
                <ThemeToggle showLabels />
              </div>

              <div className="mt-4 px-1" onClick={() => setIsOpen(false)}>
                <LoginLogoutButton fullWidth />
              </div>
            </div>
          </div>
        )}
      </header>

      {showSearch && signedIn && (
        <div className="sticky top-16 z-40 border-b border-line bg-surface px-4 py-3 shadow-sm md:hidden">
          <ProfileSearch autoFocus />
        </div>
      )}

      {showInstallPopup && (
        <InstallInstructions onClose={() => setShowInstallPopup(false)} />
      )}
    </>
  );
}
