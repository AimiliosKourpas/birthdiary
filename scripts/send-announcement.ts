/**
 * Sends the BirthDiary v2 announcement. Run by hand, never by the website:
 * there is no web address that can start it or list who it goes to.
 *
 *   npm run announce                     dry run: checks and counts only
 *   npm run announce -- --report         how sent emails are doing
 *   npm run announce -- --send --confirm=27   really send, to exactly 27
 *   npm run announce -- --test-to=you@example.com           checks a test email
 *   npm run announce -- --test-to=you@example.com --send    sends ONE test email
 *
 * A test email goes only to an address that has a BirthDiary account (so
 * its unsubscribe link is real), is marked [TEST], and is not recorded in
 * email_sends, so it never stops that person getting the real one.
 *
 * Prints counts, never names or addresses.
 */
import React from 'react';
import { createClient } from '@supabase/supabase-js';
import { Resend } from 'resend';
import ProductUpdateEmail, {
  ANNOUNCEMENT_GIF,
  ANNOUNCEMENT_STILL,
  ANNOUNCEMENT_SUBJECT,
} from '../emails/ProductUpdateEmail';
import { runAnnouncement, selectAnnouncementRecipients } from '../lib/email/announcement';
import { deliverEmail } from '../lib/email/birthday-emails';
import { composeEmail } from '../lib/email/compose';
import { unsubscribeUrl } from '../lib/email/unsubscribe';

const CAMPAIGN = 'birthdiary-v2';
const args = process.argv.slice(2);
const wantsToSend = args.includes('--send');
const confirmed = Number(args.find((a) => a.startsWith('--confirm='))?.split('=')[1]);
const earlyReminders = args.includes('--early-reminders');
const testTo = args.find((a) => a.startsWith('--test-to='))?.slice('--test-to='.length).trim().toLowerCase();

function env(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing from .env.local`);
  return value;
}

const db = createClient(env('NEXT_PUBLIC_SUPABASE_URL'), env('SUPABASE_SERVICE_ROLE_KEY'), {
  auth: { persistSession: false },
});
const resend = new Resend(env('RESEND_API_KEY'));
const secret = env('CRON_SECRET');
const pause = () => new Promise<void>((resolve) => setTimeout(resolve, 700));

function must<T>({ data, error }: { data: T; error: { message: string } | null }): T {
  if (error) throw new Error(error.message);
  return data;
}

async function findRecipients() {
  const profiles = must(await db.from('profiles').select('id, email, full_name')) ?? [];
  const settings =
    must(await db.from('profile_settings').select('user_id').eq('notifications_enabled', false)) ??
    [];

  const confirmedIds = new Set<string>();
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(error.message);
    for (const user of data.users) if (user.email_confirmed_at) confirmedIds.add(user.id);
    if (data.users.length < 200) break;
  }

  const preferences = await db
    .from('email_preferences')
    .select('user_id')
    .eq('announcements', false);

  return {
    tableReady: !preferences.error,
    ...selectAnnouncementRecipients({
      profiles,
      confirmedIds,
      notificationsOffIds: new Set(settings.map((row) => row.user_id as string)),
      announcementsOffIds: new Set((preferences.data ?? []).map((row) => row.user_id as string)),
    }),
  };
}

/** Everything the email depends on must be live. Returns what is not. */
async function findBlockers(tableReady: boolean, sampleUserId?: string) {
  const blockers: string[] = [];
  const get = (url: string) => fetch(url).catch(() => null);

  for (const [url, type] of [
    [ANNOUNCEMENT_GIF, 'image/gif'],
    [ANNOUNCEMENT_STILL, 'image/png'],
  ]) {
    const res = await get(url);
    if (!res?.ok || !res.headers.get('content-type')?.startsWith(type)) {
      blockers.push(`v2 is not deployed: ${url} is not available`);
    }
  }

  if (!tableReady) blockers.push('supabase/proposed/2-email-preferences.sql has not been run');
  else {
    const ledger = await db.from('email_sends').select('user_id').limit(1);
    if (ledger.error) blockers.push('the email_sends table is not ready');
  }

  // Opening an unsubscribe link changes nothing. It only answers 200 when
  // the website's CRON_SECRET matches the one used here.
  if (sampleUserId) {
    const res = await get(unsubscribeUrl(sampleUserId, secret, 'announcements'));
    if (res?.status !== 200) {
      blockers.push('unsubscribe links do not work (v2 not deployed, or CRON_SECRET differs)');
    }
  }

  return blockers;
}

async function claim(userId: string) {
  const { error } = await db
    .from('email_sends')
    .insert({ campaign: CAMPAIGN, user_id: userId, status: 'sending' });
  if (!error) return true;
  if (error.code !== '23505') throw new Error(error.message);

  // Already there. Only a clear failure may be tried again.
  const retried = must(
    await db
      .from('email_sends')
      .update({ status: 'sending', updated_at: new Date().toISOString() })
      .match({ campaign: CAMPAIGN, user_id: userId, status: 'failed' })
      .select('user_id')
  );
  return (retried ?? []).length > 0;
}

async function report() {
  const rows =
    must(await db.from('email_sends').select('status, resend_id').eq('campaign', CAMPAIGN)) ?? [];
  const counts: Record<string, number> = {};

  for (const row of rows) {
    let state = row.status as string;
    if (row.resend_id) {
      const { data } = await resend.emails.get(row.resend_id as string);
      state = data?.last_event ?? state;
      await pause();
    }
    counts[state] = (counts[state] ?? 0) + 1;
  }
  console.log('Announcement status:', counts);
}

function announcementEmail(recipient: { id: string; email: string; full_name?: string | null }, subject: string) {
  const unsubscribe = unsubscribeUrl(recipient.id, secret, 'announcements');
  return composeEmail({
    to: recipient.email,
    subject,
    element: React.createElement(ProductUpdateEmail, {
      name: recipient.full_name || undefined,
      unsubscribeUrl: unsubscribe,
      earlyReminders,
    }),
    unsubscribe,
  });
}

async function sendTest(address: string) {
  const profiles = must(await db.from('profiles').select('id, email, full_name')) ?? [];
  const owner = profiles.find((p) => (p.email ?? '').trim().toLowerCase() === address);
  if (!owner) throw new Error('Test emails go only to an address that has a BirthDiary account.');

  const blockers = await findBlockers(true, owner.id as string);
  for (const blocker of blockers) console.log('BLOCKED:', blocker);
  if (blockers.length > 0) throw new Error('Not sending while anything above is blocked.');

  if (!wantsToSend) return console.log('Test check passed. Add --send to send ONE test email.');

  const email = await announcementEmail(
    { id: owner.id as string, email: owner.email as string, full_name: owner.full_name as string | null },
    `[TEST] ${ANNOUNCEMENT_SUBJECT}`
  );
  const outcome = await deliverEmail(
    () => resend.emails.send(email, { idempotencyKey: `${CAMPAIGN}-test/${owner.id}/${Date.now()}` }),
    { idempotent: true }
  );
  console.log(outcome.ok ? 'Test email sent: 1.' : `Test email failed: ${outcome.error}`);
  if (!outcome.ok) process.exitCode = 1;
}

async function main() {
  if (args.includes('--report')) return report();
  if (testTo) return sendTest(testTo);

  const { recipients, excluded, tableReady } = await findRecipients();
  const blockers = await findBlockers(tableReady, recipients[0]?.id);

  console.log(`Would send to: ${recipients.length}`);
  console.log('Left out:', excluded);
  for (const blocker of blockers) console.log('BLOCKED:', blocker);

  if (!wantsToSend) return console.log('Dry run. Nothing was sent.');
  if (blockers.length > 0) throw new Error('Not sending while anything above is blocked.');
  if (confirmed !== recipients.length) {
    throw new Error(`To send, add --confirm=${recipients.length}`);
  }

  const totals = await runAnnouncement(recipients, {
    claim,
    pause,
    send: async (recipient) => {
      const email = await announcementEmail(recipient, ANNOUNCEMENT_SUBJECT);
      return deliverEmail(
        () => resend.emails.send(email, { idempotencyKey: `${CAMPAIGN}/${recipient.id}` }),
        { idempotent: true }
      );
    },
    finish: async (userId, outcome) => {
      must(
        await db
          .from('email_sends')
          .update({
            status: outcome.ok ? 'sent' : 'failed',
            resend_id: outcome.ok ? outcome.id : null,
            error: outcome.ok ? null : outcome.error,
            updated_at: new Date().toISOString(),
          })
          .match({ campaign: CAMPAIGN, user_id: userId })
      );
    },
  });

  console.log('Done:', totals);
  if (totals.failed > 0 || totals.notReached > 0) process.exitCode = 1;
}

main().catch((error) => {
  console.error('Stopped:', error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
