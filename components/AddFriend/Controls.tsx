'use client';

import React from 'react';
import { RefreshCw, Search, X } from 'lucide-react';

interface Props {
  query: string;
  onQueryChange: (q: string) => void;
  reload: () => void;
  loading?: boolean;
}

/** The search box for the birthday list. */
export function FriendSearch({
  query,
  onQueryChange,
}: Pick<Props, 'query' | 'onQueryChange'>) {
  return (
    <div className="relative w-full">
      <Search
        className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        aria-hidden="true"
      />

      <input
        type="search"
        value={query}
        onChange={(e) => onQueryChange(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') onQueryChange('');
        }}
        aria-label="Search your birthday list by name"
        placeholder="Search friends..."
        className="bd-input min-h-11 truncate rounded-full pl-11 pr-11 placeholder-shown:pr-4 [&::-webkit-search-cancel-button]:hidden"
      />

      {query && (
        <button
          onClick={() => onQueryChange('')}
          type="button"
          aria-label="Clear search"
          className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-muted transition-colors hover:bg-soft hover:text-fg"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** The reload button for the birthday list. */
export function ReloadButton({ reload, loading }: Pick<Props, 'reload' | 'loading'>) {
  return (
    <button
      onClick={reload}
      disabled={loading}
      aria-label="Reload friends"
      title="Reload friends"
      className="bd-icon-btn"
      type="button"
    >
      <RefreshCw className={`h-5 w-5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
    </button>
  );
}

export default function Controls({ query, onQueryChange, reload, loading }: Props) {
  return (
    <div className="flex w-full items-center gap-2">
      <FriendSearch query={query} onQueryChange={onQueryChange} />
      <ReloadButton reload={reload} loading={loading} />
    </div>
  );
}
