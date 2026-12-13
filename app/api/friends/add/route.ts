import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { adminSupabase } from '@/utils/supabase/adminClient';
import { isUuid, perMinute } from '@/lib/people-search';
import { normalizeBirthday } from '@/lib/birthdays';

const mayLink = perMinute(10);

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return fail('Unauthorized', 401);
  }

  const body = await req.json().catch(() => null);

  if (!body || typeof body !== 'object') {
    return fail('Invalid request', 400);
  }

  let friendName: unknown = body.name;
  let friendBirthday: unknown = body.birthday;
  const linkedProfileId: unknown = body.linkedProfileId || null;

  if (linkedProfileId !== null) {
    if (!isUuid(linkedProfileId) || linkedProfileId.toLowerCase() === user.id.toLowerCase()) {
      return fail('Friend profile not found', 404);
    }

    if (!mayLink(user.id)) {
      return fail('Too many requests. Please wait a minute.', 429);
    }

    // Runs with the server's key, only after the sign-in check above, for
    // exactly one person and only the two values that get saved.
    const { data: friendProfile, error: profileError } = await adminSupabase
      .from('profiles')
      .select('full_name, birthdate')
      .eq('id', linkedProfileId)
      .maybeSingle();

    if (profileError) {
      console.error('Friend lookup failed:', profileError.message);
      return fail('Something went wrong. Please try again.', 500);
    }

    if (!friendProfile) {
      return fail('Friend profile not found', 404);
    }

    if (!friendProfile.birthdate) {
      return fail('This person hasn’t added their birthday yet.', 400);
    }

    friendName = friendProfile.full_name;
    // Only the calendar date, even if the column ever holds a timestamp.
    friendBirthday = String(friendProfile.birthdate).slice(0, 10);
  }

  const name = typeof friendName === 'string' ? friendName.trim() : '';

  if (!name || !friendBirthday) {
    return fail('Friend name and birthday are required', 400);
  }

  if (name.length > 200) {
    return fail('Please check the name and birthday.', 400);
  }

  const birthday = normalizeBirthday(friendBirthday);

  if (!birthday) {
    return fail('Please enter a real date of birth that isn’t in the future.', 400);
  }

  // Saved as the signed-in person, so the database's own rules still apply.
  const { error } = await supabase.from('friends').insert({
    owner_id: user.id,
    linked_profile_id: linkedProfileId,
    name,
    birthday,
  });

  if (error) {
    console.error('Adding a friend failed:', error.message);
    return fail('Something went wrong. Please try again.', 500);
  }

  return NextResponse.json({ success: true });
}
