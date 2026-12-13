import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { normalizeBirthday } from '@/lib/birthdays';

export async function POST(req: Request) {
  const supabase = await createClient();
  const body = await req.json();
  const { friendId, name, birthday } = body;

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Leaving the birthday out keeps the stored one; a wrong one is refused.
  if (birthday !== undefined && !normalizeBirthday(birthday)) {
    return NextResponse.json({ error: 'Please enter a real date of birth that isn’t in the future.' }, { status: 400 });
  }

  if (name !== undefined && (typeof name !== 'string' || !name.trim())) {
    return NextResponse.json({ error: 'Please enter a name.' }, { status: 400 });
  }

  const { error } = await supabase
    .from('friends')
    .update({ name, birthday })
    .eq('id', friendId)
    .eq('owner_id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
