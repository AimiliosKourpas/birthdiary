import { adminSupabase } from '@/utils/supabase/adminClient';
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import React from 'react';
import HappyBirthdayEmail from '@/emails/HappyBirthdayEmail';
import { formatDateOnly, utcToday } from '@/lib/birthdays';
import { deliverEmail, selectHappyBirthdayRecipients } from '@/lib/email/birthday-emails';
import { composeEmail } from '@/lib/email/compose';
import { unsubscribeUrl } from '@/lib/email/unsubscribe';

const resend = new Resend(process.env.RESEND_API_KEY!);

// One email at a time, with room for retries.
export const maxDuration = 60;
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  // Without the first check, a missing CRON_SECRET would let
  // "Bearer undefined" in.
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get('Authorization') !== `Bearer ${secret}`) {
    return new NextResponse('Unauthorized', { status: 401 });
  }

  const { data: profiles, error } = await adminSupabase
    .from('profiles')
    .select('id, full_name, email, birthdate')
    .not('birthdate', 'is', null)
    .not('email', 'is', null);

  if (error) {
    console.error('Failed to fetch profiles:', error);

    return NextResponse.json(
      { error: 'Failed to fetch profiles' },
      { status: 500 }
    );
  }

  // Users who turned notifications off must not be emailed. If this
  // lookup fails, stop rather than risk emailing someone who opted out.
  const { data: optedOut, error: settingsError } = await adminSupabase
    .from('profile_settings')
    .select('user_id')
    .eq('notifications_enabled', false);

  if (settingsError) {
    console.error('Failed to fetch notification settings:', settingsError);

    return NextResponse.json(
      { error: 'Failed to fetch notification settings' },
      { status: 500 }
    );
  }

  // The job has no per-user timezone, so "today" is the UTC calendar date.
  const today = utcToday();
  const day = formatDateOnly(today);

  const birthdayUsers = selectHappyBirthdayRecipients(
    profiles || [],
    (optedOut || []).map((row) => row.user_id as string),
    today
  );

  let sent = 0;
  let failed = 0;

  for (const user of birthdayUsers) {
    const unsubscribe = unsubscribeUrl(user.id, secret);
    const email = await composeEmail({
      to: user.email,
      subject: `🎂 Happy Birthday${user.full_name ? `, ${user.full_name}` : ''}!`,
      element: React.createElement(HappyBirthdayEmail, {
        name: user.full_name || 'friend',
        unsubscribeUrl: unsubscribe,
      }),
      unsubscribe,
    });

    // Running the job twice on one day sends nothing twice: Resend refuses
    // a key it has already seen in the last 24 hours.
    const outcome = await deliverEmail(
      () => resend.emails.send(email, { idempotencyKey: `happy-birthday/${day}/${user.id}` }),
      { idempotent: true }
    );

    if (outcome.ok) {
      sent++;
      console.log(`Happy birthday email accepted for user ${user.id}`);
    } else {
      failed++;
      console.error(`Happy birthday email failed for user ${user.id}: ${outcome.error}`);
    }
  }

  // A failing status makes the run show up as failed in Vercel's cron logs.
  return NextResponse.json(
    { success: failed === 0, birthdaysFound: birthdayUsers.length, sent, failed },
    { status: failed === 0 ? 200 : 500 }
  );
}
