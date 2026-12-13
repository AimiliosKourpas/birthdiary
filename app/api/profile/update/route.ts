import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { normalizeBirthday } from '@/lib/birthdays';

export async function POST(req: Request) {
  const supabase = await createClient();
  const body = await req.json();
  const { full_name, birthdate } = body;

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Leaving the birthdate out keeps the stored one; a wrong one is refused.
  if (birthdate !== undefined && birthdate !== null && !normalizeBirthday(birthdate)) {
    return NextResponse.json({ error: 'Please enter a real date of birth that isn’t in the future.' }, { status: 400 });
  }

  const { error } = await supabase
    .from('profiles')
    .update({ full_name, birthdate })
    .eq('id', user.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
