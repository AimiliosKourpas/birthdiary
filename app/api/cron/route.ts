import { adminSupabase } from '@/utils/supabase/adminClient';
import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import React from 'react';
import Welcome from '@/emails/WelcomeEmail';
import { formatDateOnly, utcToday } from '@/lib/birthdays';
import EarlyReminderEmail from '@/emails/EarlyReminderEmail';
import {
  deliverEmail,
  EARLY_REMINDER_DAYS,
  selectFriendsWithBirthdayIn,
  selectFriendsWithBirthdayOn,
} from '@/lib/email/birthday-emails';
import { composeEmail, earlyReminderSubject, reminderSubject } from '@/lib/email/compose';
import { isMissingTable } from '@/lib/email/preferences';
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

  const supabase = adminSupabase;

  const { data: dayOfRows, error: dayOfError } = await supabase
    .from('profile_settings')
    .select('user_id')
    .eq('notifications_enabled', true);

  if (dayOfError || !dayOfRows) {
    console.error('Error fetching users:', dayOfError?.message);
    return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
  }

  // The job has no per-user timezone, so "today" is the UTC calendar date.
  const today = utcToday();
  const day = formatDateOnly(today);

  const totals = { sent: 0, earlySent: 0, failed: 0, skipped: 0 };

  // Early reminders are a separate choice. If it cannot be read, today's
  // birthdays must still go out.
  const { data: earlyRows, error: earlyError } = await supabase
    .from('email_preferences')
    .select('user_id')
    .eq('early_reminders', true);

  if (earlyError && !isMissingTable(earlyError)) {
    totals.failed++;
    console.error('Failed to fetch early reminder choices:', earlyError.message);
  }

  const wantsDayOf = new Set(dayOfRows.map((row) => row.user_id as string));
  const wantsEarly = new Set((earlyRows ?? []).map((row) => row.user_id as string));

  for (const userId of new Set([...wantsDayOf, ...wantsEarly])) {
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('email, full_name')
      .eq('id', userId)
      .maybeSingle();

    if (profileError) {
      totals.failed++;
      console.error(`Failed to fetch profile for user ${userId}:`, profileError.message);
      continue;
    }

    if (!profile?.email) {
      totals.skipped++;
      console.warn(`Skipping user ${userId}, no profile/email found.`);
      continue;
    }

    const { data: friends, error: friendsError } = await supabase
      .from('friends')
      .select('name, birthday')
      .eq('owner_id', userId);

    if (friendsError) {
      totals.failed++;
      console.error(`Failed to fetch friends for user ${userId}:`, friendsError.message);
      continue;
    }

    const unsubscribe = unsubscribeUrl(userId, secret);
    const shared = { name: profile.full_name || undefined, today, unsubscribeUrl: unsubscribe };

    // Running the job twice on one day sends nothing twice: Resend refuses
    // a key it has already seen in the last 24 hours.
    const send = async (kind: string, subject: string, element: React.ReactElement) => {
      const email = await composeEmail({ to: profile.email, subject, element, unsubscribe });
      const outcome = await deliverEmail(
        () => resend.emails.send(email, { idempotencyKey: `${kind}/${day}/${userId}` }),
        { idempotent: true }
      );

      if (!outcome.ok) {
        totals.failed++;
        console.error(`${kind} email failed for user ${userId}: ${outcome.error}`);
      }
      return outcome.ok;
    };

    const celebrating = wantsDayOf.has(userId)
      ? selectFriendsWithBirthdayOn(friends ?? [], today)
      : [];

    if (celebrating.length > 0) {
      const ok = await send(
        'birthday-reminder',
        reminderSubject(celebrating.map((friend) => friend.name)),
        React.createElement(Welcome, { ...shared, friends: celebrating })
      );
      if (ok) totals.sent++;
    }

    const soon = wantsEarly.has(userId)
      ? selectFriendsWithBirthdayIn(friends ?? [], EARLY_REMINDER_DAYS, today)
      : [];

    if (soon.length > 0) {
      const ok = await send(
        'early-reminder',
        earlyReminderSubject(soon.map((friend) => friend.name), EARLY_REMINDER_DAYS),
        React.createElement(EarlyReminderEmail, { ...shared, friends: soon })
      );
      if (ok) totals.earlySent++;
    }
  }

  // A failing status makes the run show up as failed in Vercel's cron logs.
  return NextResponse.json(
    { success: totals.failed === 0, ...totals },
    { status: totals.failed === 0 ? 200 : 500 }
  );
}
