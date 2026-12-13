import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { adminSupabase } from '@/utils/supabase/adminClient';
import {
  cleanSearchTerm,
  isSearchable,
  literalPattern,
  maskEmail,
  perMinute,
} from '@/lib/people-search';

const maySearch = perMinute(40);

export async function GET(req: Request) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const term = cleanSearchTerm(new URL(req.url).searchParams.get('q') ?? '');

  if (!isSearchable(term)) {
    return NextResponse.json({ profiles: [] });
  }

  if (!maySearch(user.id)) {
    return NextResponse.json({ error: 'Too many searches. Please wait a minute.' }, { status: 429 });
  }

  // Runs with the server's key, only after the sign-in check above, and
  // reads only these three columns. A name matches in part; an email
  // address only when typed in full.
  const people = () =>
    adminSupabase.from('profiles').select('id, full_name, email').neq('id', user.id).limit(10);

  const pattern = literalPattern(term);
  const [byName, byEmail] = await Promise.all([
    people().ilike('full_name', `%${pattern}%`),
    term.includes('@') ? people().ilike('email', pattern) : { data: [], error: null },
  ]);

  const error = byName.error ?? byEmail.error;

  if (error || !byName.data || !byEmail.data) {
    console.error('People search failed:', error?.message);
    return NextResponse.json({ error: 'Search failed. Please try again.' }, { status: 500 });
  }

  const found = new Map([...byEmail.data, ...byName.data].map((person) => [person.id, person]));

  return NextResponse.json({
    profiles: [...found.values()].slice(0, 10).map(({ id, full_name, email }) => ({
      id,
      full_name,
      email: maskEmail(email),
    })),
  });
}
