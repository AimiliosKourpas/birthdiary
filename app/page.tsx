'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CalendarHeart, Gift, Plus } from 'lucide-react';
import { createBrowserClient } from '@supabase/ssr';

import FriendList from '@/components/AddFriend/FriendList';
import { FriendSearch, ReloadButton } from '@/components/AddFriend/Controls';
import { FRIENDS_CHANGED_EVENT } from '@/components/ProfileSearch';
import SortAndFilter, { type FilterType, type SortType } from '@/components/SortAndFilter';
import ConfettiBackground from '@/components/ui/ConfettiBackground';
import HeroHeader from '@/components/ui/HeroHeader';
import ReminderPrompt from '@/components/ReminderPrompt';
import CookieConsentBanner from '@/components/CookieConsentBanner';
import { getDaysUntilNextBirthday, selectFriends } from '@/lib/friends/helpers';
import { compareDateOnly, localToday } from '@/lib/birthdays';

interface Friend {
  id: string;
  name: string;
  birthday: string;
}

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function Home() {
  const [friends, setFriends] = useState<Friend[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [reloadLoading, setReloadLoading] = useState(false);
  const [loadFailed, setLoadFailed] = useState(false);
  const [filter, setFilter] = useState<FilterType>('all');
  // null until the user picks one, so each filter can have a fitting default.
  const [chosenSort, setSort] = useState<SortType | null>(null);
  const sort = chosenSort ?? (filter === 'upcoming' ? 'upcoming' : 'nameAsc');
  const [today, setToday] = useState(localToday);
  const [userName, setUserName] = useState<string | null>(null);

  const router = useRouter();

  useEffect(() => {
    const checkSessionAndFetchUser = async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push('/about');
        return;
      }

      const userId = session.user.id;

      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name')
        .eq('id', userId)
        .single();

      const name = profile?.full_name || session.user.email?.split('@')[0] || 'Friend';
      setUserName(name);

      try {
        await fetchFriends();
      } finally {
        setLoading(false);
      }
    };

    checkSessionAndFetchUser();
  }, [router]);

  // The search in the navigation bar can add a friend while this page is
  // open; it announces that with an event so the list can refresh.
  useEffect(() => {
    const onFriendsChanged = () => {
      fetchFriends();
    };

    window.addEventListener(FRIENDS_CHANGED_EVENT, onFriendsChanged);
    return () => window.removeEventListener(FRIENDS_CHANGED_EVENT, onFriendsChanged);
  }, []);

  async function fetchFriends() {
    try {
      setReloadLoading(true);

      const res = await fetch('/api/friends/list');
      const data = await res.json();

      if (res.ok) {
        setFriends(data.friends);
        setLoadFailed(false);
      } else {
        setLoadFailed(true);
      }
    } catch (err) {
      console.error('Failed to fetch friends:', err);
      setLoadFailed(true);
    } finally {
      setReloadLoading(false);
    }
  }

  // The installed app can stay open overnight: pick up the new date when
  // the person comes back to it.
  useEffect(() => {
    const refreshToday = () => {
      const now = localToday();
      setToday((old) => (compareDateOnly(old, now) === 0 ? old : now));
    };

    document.addEventListener('visibilitychange', refreshToday);
    return () => document.removeEventListener('visibilitychange', refreshToday);
  }, []);

  const nextBirthday = useMemo(() => {
    return (
      friends
        .map((friend) => ({
          ...friend,
          daysUntil: getDaysUntilNextBirthday(friend.birthday, today),
        }))
        .filter((friend) => !Number.isNaN(friend.daysUntil))
        .sort((a, b) => a.daysUntil - b.daysUntil)[0] ?? null
    );
  }, [friends, today]);

  const filteredFriends = useMemo(
    () => selectFriends(friends, { filter, query: searchTerm, sort }, today),
    [friends, filter, sort, searchTerm, today]
  );

  if (loading) {
    return (
      <main className="bd-page">
        <div className="flex min-h-[60vh] items-center justify-center">
          <div role="status" className="bd-card px-6 py-5 text-center">
            <p className="text-lg font-bold text-brand-ink">
              Opening your birthday diary... 🎈
            </p>
          </div>
        </div>
      </main>
    );
  }

  const celebrationToday = nextBirthday?.daysUntil === 0;

  return (
    <>
      <CookieConsentBanner />

      <main className="bd-page">
        <ConfettiBackground />

        <div className="relative z-10 mx-auto w-full max-w-3xl space-y-5">
          <HeroHeader userName={userName} />

          <div role="alert" className="empty:hidden">
            {loadFailed && (
              <div className="bd-notice bd-notice-error flex flex-wrap items-center justify-between gap-3">
                <p>
                  {friends.length > 0
                    ? 'We couldn’t refresh your birthdays just now.'
                    : 'We couldn’t load your birthdays just now. They’re still saved.'}
                </p>
                <button
                  type="button"
                  onClick={fetchFriends}
                  disabled={reloadLoading}
                  className="bd-btn bd-btn-secondary"
                >
                  {reloadLoading ? 'Trying...' : 'Try again'}
                </button>
              </div>
            )}
          </div>

          {/* If nothing could be loaded, the notice above replaces the rest:
              showing "no birthdays yet" would be wrong and alarming. */}
          {!(loadFailed && friends.length === 0) && (
            <>
          <section
            aria-labelledby="next-celebration-title"
            className={`bd-card relative overflow-hidden p-6 ${
              celebrationToday ? 'bd-celebrate' : ''
            }`}
          >
            <div aria-hidden="true" className="absolute right-5 top-5 text-3xl">🎂</div>

            <p
              id="next-celebration-title"
              className={`flex items-center gap-2 text-xs font-bold uppercase tracking-wide ${
                celebrationToday ? 'text-white' : 'text-brand-ink'
              }`}
            >
              <CalendarHeart className="h-4 w-4" aria-hidden="true" />
              Next celebration
            </p>

            {nextBirthday ? (
              <>
                <h2
                  className={`mt-2 break-words pr-10 text-2xl font-extrabold tracking-tight sm:text-3xl ${
                    celebrationToday ? 'text-white' : 'text-fg'
                  }`}
                >
                  {nextBirthday.name}
                </h2>

                <p className={`mt-1 text-base ${celebrationToday ? 'text-white' : 'text-body'}`}>
                  {nextBirthday.daysUntil === 0
                    ? 'Birthday is today! 🎉'
                    : nextBirthday.daysUntil === 1
                      ? 'Birthday is tomorrow ✨'
                      : `Coming in ${nextBirthday.daysUntil} days`}
                </p>

                {nextBirthday.daysUntil <= 7 && (
                  <p
                    className={`mt-4 flex items-center gap-2 text-sm font-semibold ${
                      celebrationToday ? 'text-white' : 'text-berry'
                    }`}
                  >
                    <Gift className="h-4 w-4" aria-hidden="true" />
                    Don’t forget to send some love
                  </p>
                )}
              </>
            ) : (
              <>
                <h2 className="mt-2 text-2xl font-extrabold tracking-tight text-fg">
                  No birthdays yet
                </h2>
                <p className="mt-1 text-base text-body">
                  Add your first friend and your next celebration will appear here.
                </p>
              </>
            )}
          </section>

          <ReminderPrompt />

          <section aria-label="Find birthdays" className="bd-card p-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="basis-full sm:basis-0 sm:flex-1">
                <FriendSearch query={searchTerm} onQueryChange={setSearchTerm} />
              </div>

              <SortAndFilter
                filter={filter}
                setFilter={setFilter}
                sort={sort}
                setSort={setSort}
              />

              <ReloadButton reload={fetchFriends} loading={reloadLoading} />

              <Link href="/add-friend" className="bd-btn bd-btn-primary ml-auto">
                <Plus className="h-5 w-5" aria-hidden="true" />
                Add<span className="sr-only"> a birthday</span>
              </Link>
            </div>
          </section>

          <FriendList
            friends={filteredFriends}
            filter={filter}
            onShowAll={() => {
              setFilter('all');
              setSearchTerm('');
            }}
            totalCount={friends.length}
            editingId={editingId}
            setEditingId={setEditingId}
            fetchFriends={fetchFriends}
          />
            </>
          )}
        </div>
      </main>
    </>
  );
}
