'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AddFriendForm from '../../components/AddFriend/AddFriendForm';
import { createBrowserClient } from '@supabase/ssr';

const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default function AddFriendPage() {
  const router = useRouter();
  const [checkingAuth, setCheckingAuth] = useState(true);

  useEffect(() => {
    async function checkAuth() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        router.push('/about');
      } else {
        setCheckingAuth(false);
      }
    }

    checkAuth();
  }, [router]);

  if (checkingAuth) {
    return (
      <main className="bd-page">
        <div className="flex min-h-[60vh] items-center justify-center">
          <div role="status" className="bd-card px-6 py-5 text-center">
            <p className="text-lg font-bold text-brand-ink">Loading your diary... 🎈</p>
          </div>
        </div>
      </main>
    );
  }

  return <AddFriendForm />;
}
