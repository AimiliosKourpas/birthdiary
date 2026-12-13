'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, X, UserPlus, Cake, CheckCircle, XCircle } from 'lucide-react';

interface Profile {
  id: string;
  full_name: string;
  email: string;
  birthdate: string | null;
}

type Feedback = { type: 'success' | 'error'; text: string };

/** Other pages listen for this to refresh their friend list. */
export const FRIENDS_CHANGED_EVENT = 'bd-friends-changed';

export default function ProfileSearch({ autoFocus = false }: { autoFocus?: boolean }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [visible, setVisible] = useState(false);
  const [addingId, setAddingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    if (query.trim() === '') {
      setResults([]);
      setVisible(false);
      setLoading(false);
      return;
    }

    // Set when the query changes, so a slow old answer can't replace a newer one.
    let outdated = false;

    const timeout = setTimeout(async () => {
      setLoading(true);

      try {
        const res = await fetch(`/api/profile/search?q=${encodeURIComponent(query)}`);
        if (!res.ok) throw new Error();

        const json = await res.json();
        if (outdated) return;

        setResults(json.profiles);
        setVisible(true);
      } catch {
        if (outdated) return;
        setResults([]);
        setVisible(false);
        setFeedback({ type: 'error', text: 'Search isn’t working right now. Please try again.' });
      } finally {
        if (!outdated) setLoading(false);
      }
    }, 300);

    return () => {
      outdated = true;
      clearTimeout(timeout);
    };
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setVisible(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);

    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const clearSearch = () => {
    setQuery('');
    setVisible(false);
    inputRef.current?.blur();
  };

  async function addFriend(profile: Profile) {
    setAddingId(profile.id);
    setFeedback(null);

    try {
      const res = await fetch('/api/friends/add', {
        method: 'POST',
        body: JSON.stringify({ linkedProfileId: profile.id }),
        headers: { 'Content-Type': 'application/json' },
      });

      const json = await res.json().catch(() => null);

      if (res.ok) {
        setFeedback({
          type: 'success',
          text: `🎉 ${profile.full_name || 'Friend'} added to your diary!`,
        });
        clearSearch();
        window.dispatchEvent(new Event(FRIENDS_CHANGED_EVENT));
      } else {
        setFeedback({ type: 'error', text: json?.error || 'Failed to add friend' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Failed to add friend. Please try again.' });
    } finally {
      setAddingId(null);
    }
  }

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
          aria-hidden="true"
        />

        <input
          ref={inputRef}
          type="search"
          aria-label="Find people on BirthDiary by name or email"
          placeholder="Search friends..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setFeedback(null);
          }}
          onFocus={() => query && setVisible(true)}
          className="bd-input rounded-full pl-11 pr-11 shadow-sm [&::-webkit-search-cancel-button]:hidden"
        />

        {query && (
          <button
            onClick={clearSearch}
            type="button"
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-soft hover:text-fg"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Announced by screen readers when a friend is added or adding fails. */}
      <div role="status" aria-live="polite">
        {feedback && (
          <p
            className={`bd-notice mt-2 flex items-center gap-2 shadow-lg ${
              feedback.type === 'success' ? 'bd-notice-success' : 'bd-notice-error'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
            )}
            {feedback.text}
          </p>
        )}
      </div>

      {visible && (
        <div className="bd-card absolute left-0 right-0 z-50 mt-2 max-h-72 overflow-y-auto p-2 shadow-xl">
          {loading ? (
            <div className="flex items-center gap-2 rounded-2xl p-4 text-sm font-semibold text-muted">
              <Cake className="h-4 w-4" aria-hidden="true" />
              Searching...
            </div>
          ) : results.length === 0 ? (
            <div className="rounded-2xl p-4 text-sm font-semibold text-muted">
              No users found 🎈
            </div>
          ) : (
            <ul className="space-y-1">
              {results.map((profile) => (
                <li
                  key={profile.id}
                  className="flex items-center justify-between gap-3 rounded-2xl p-3 transition-colors hover:bg-soft"
                >
                  <div className="min-w-0">
                    <div className="truncate font-bold text-fg">
                      {profile.full_name || 'Birthday friend'}
                    </div>
                    <div className="truncate text-xs text-muted">{profile.email}</div>
                  </div>

                  <button
                    onClick={() => addFriend(profile)}
                    disabled={addingId === profile.id}
                    type="button"
                    aria-label={`Add ${profile.full_name || 'this person'} to your diary`}
                    className="bd-btn bd-btn-primary min-h-9 shrink-0 px-3.5 py-1.5 text-xs"
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    {addingId === profile.id ? 'Adding...' : 'Add'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
