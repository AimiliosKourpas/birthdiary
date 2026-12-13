'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import FriendItem from './FriendItem';
import { Cake, PlusCircle } from 'lucide-react';
import Link from 'next/link';
import { UPCOMING_DAYS, type FilterType } from '@/lib/friends/helpers';

interface Friend {
  id: string;
  name: string;
  birthday: string;
}

interface FriendListProps {
  friends: Friend[];
  /** How many birthdays the user has in total, before search and filters. */
  totalCount?: number;
  editingId: string | null;
  setEditingId: (id: string | null) => void;
  fetchFriends: () => void;
  filter?: FilterType;
  /** Clears the search and the filter. */
  onShowAll?: () => void;
}

const TITLES: Record<FilterType, string> = {
  all: 'Birthday list',
  thisMonth: 'Birthdays this month',
  today: 'Birthdays today',
  upcoming: 'Upcoming birthdays',
};

const NOTHING_FOUND: Record<FilterType, { title: string; text: string }> = {
  all: { title: 'No birthdays match 🔎', text: 'Try a different search.' },
  thisMonth: {
    title: 'Nothing this month 🗓️',
    text: 'No birthdays match in this calendar month.',
  },
  today: { title: 'No birthdays today 🌸', text: 'Nobody in this list is celebrating today.' },
  upcoming: {
    title: 'All quiet for now 🌙',
    text: `No birthdays match in the next ${UPCOMING_DAYS} days.`,
  },
};

const INITIAL_VISIBLE = 8;
const LOAD_STEP = 8;

export default function FriendList({
  friends,
  totalCount = friends.length,
  editingId,
  setEditingId,
  fetchFriends,
  filter = 'all',
  onShowAll,
}: FriendListProps) {
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const loaderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setVisibleCount(INITIAL_VISIBLE);
  }, [friends]);

  const visibleFriends = useMemo(
    () => friends.slice(0, visibleCount),
    [friends, visibleCount]
  );

  const hasMore = visibleCount < friends.length;

  useEffect(() => {
    if (!hasMore) return;

    const loader = loaderRef.current;
    if (!loader) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const firstEntry = entries[0];

        if (firstEntry.isIntersecting) {
          setVisibleCount((current) =>
            Math.min(current + LOAD_STEP, friends.length)
          );
        }
      },
      {
        root: null,
        rootMargin: '200px',
        threshold: 0,
      }
    );

    observer.observe(loader);

    return () => observer.disconnect();
  }, [hasMore, friends.length]);

  return (
    <section aria-label="Birthday list">
      {friends.length === 0 && totalCount > 0 ? (
        <div role="status" className="bd-card border-dashed px-6 py-10 text-center">
          <h2 className="text-xl font-bold text-fg">{NOTHING_FOUND[filter].title}</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-body">
            {NOTHING_FOUND[filter].text}
          </p>
          {onShowAll && (
            <button type="button" onClick={onShowAll} className="bd-btn bd-btn-secondary mt-5">
              Show all friends
            </button>
          )}
        </div>
      ) : friends.length === 0 ? (
        <div className="bd-card border-dashed px-6 py-12 text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-soft text-brand-ink">
            <Cake className="h-8 w-8" aria-hidden="true" />
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight text-fg">
            Your birthday diary is empty 🎈
          </h2>

          <p className="mx-auto mt-3 max-w-sm text-base leading-7 text-body">
            Add your first friend and start filling this little diary with special days.
          </p>

          <Link href="/add-friend" className="bd-btn bd-btn-primary mt-6 px-6">
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            Add first birthday
          </Link>
        </div>
      ) : (
        <>
          <div className="mb-3 flex items-baseline justify-between px-1">
            <h2 className="text-lg font-bold text-fg">{TITLES[filter]}</h2>
            <p className="text-sm text-muted">
              Showing {visibleFriends.length} of {friends.length}
            </p>
          </div>

          <ul className="space-y-4">
            {visibleFriends.map((friend) => (
              <FriendItem
                key={friend.id}
                friend={friend}
                isEditing={editingId === friend.id}
                setEditingId={setEditingId}
                fetchFriends={fetchFriends}
              />
            ))}
          </ul>

          {hasMore && (
            <div
              ref={loaderRef}
              role="status"
              className="flex justify-center py-8 text-sm font-semibold text-muted"
            >
              Loading more birthdays... 🎂
            </div>
          )}

          {!hasMore && friends.length > INITIAL_VISIBLE && (
            <p className="py-8 text-center text-sm font-semibold text-muted">
              You reached the end of your birthday diary ✨
            </p>
          )}
        </>
      )}
    </section>
  );
}
