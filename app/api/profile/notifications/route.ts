import { NextResponse } from 'next/server';
import { createClient } from '@/utils/supabase/server';
import { isMissingTable } from '@/lib/email/preferences';

export async function GET() {
  const supabase = await createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { data, error } = await supabase
    .from('profile_settings')
    .select('notifications_enabled')
    .eq('user_id', user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // No row means the person never chose. Report reminders as off, which is
  // what the reminder job does for them, and leave the choice to them:
  // looking at a settings page must not switch emails on.
  const { data: preferences, error: preferencesError } = await supabase
    .from('email_preferences')
    .select('early_reminders')
    .eq('user_id', user.id)
    .maybeSingle();

  if (preferencesError && !isMissingTable(preferencesError)) {
    return NextResponse.json({ error: preferencesError.message }, { status: 500 });
  }

  return NextResponse.json({
    notifications_enabled: data?.notifications_enabled ?? false,
    // Whether the person has ever chosen. If not, the home page asks.
    configured: data !== null,
    // null: not available yet, so the page does not offer it.
    early_reminders: preferencesError ? null : (preferences?.early_reminders ?? false),
  });
}

export async function POST(req: Request) {
  const supabase = await createClient();
  const body = await req.json();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  // Each choice is saved on its own, so changing one never touches the other.
  if (typeof body.early_reminders === 'boolean') {
    const { error } = await supabase
      .from('email_preferences')
      .upsert(
        { user_id: user.id, early_reminders: body.early_reminders },
        { onConflict: 'user_id' }
      );

    return error
      ? NextResponse.json({ error: error.message }, { status: 500 })
      : NextResponse.json({ success: true });
  }

  const { enabled } = body;

  if (typeof enabled !== 'boolean') {
    return NextResponse.json({ error: '`enabled` must be true or false' }, { status: 400 });
  }

  const { error: updateError } = await supabase
    .from('profile_settings')
    .upsert({ user_id: user.id, notifications_enabled: enabled }, { onConflict: 'user_id' });

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
