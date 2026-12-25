import React from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Resend } from 'resend';
import ChristmasEmail, { CHRISTMAS_SUBJECT } from '@/emails/ChristmasEmail';
import { runAnnouncement, selectAnnouncementRecipients } from './announcement';
import { deliverEmail } from './birthday-emails';
import { composeEmail } from './compose';
import { isMissingTable } from './preferences';
import { unsubscribeUrl } from './unsubscribe';

/**
 * The yearly Christmas greeting, shared by the 25 December cron job and the
 * by-hand script. Same rules as an announcement: confirmed accounts only,
 * never anyone who turned news or birthday emails off. Each person is
 * recorded in email_sends under `christmas-<year>` before the email goes
 * out, so however often this runs, nobody gets it twice in one year.
 */
export const christmasCampaign = (year: number) => `christmas-${year}`;

export async function sendChristmas({
  db,
  resend,
  secret,
  year,
  dryRun = false,
  pauseMs = 600,
}: {
  db: SupabaseClient;
  resend: Resend;
  secret: string;
  year: number;
  dryRun?: boolean;
  pauseMs?: number;
}) {
  const campaign = christmasCampaign(year);

  const profiles = await db.from('profiles').select('id, email, full_name');
  if (profiles.error) throw new Error(`profiles: ${profiles.error.message}`);

  // If any opt-out list cannot be read, stop rather than email someone who said no.
  const settings = await db
    .from('profile_settings')
    .select('user_id')
    .eq('notifications_enabled', false);
  if (settings.error) throw new Error(`profile_settings: ${settings.error.message}`);

  const preferences = await db.from('email_preferences').select('user_id').eq('announcements', false);
  if (preferences.error && !isMissingTable(preferences.error)) {
    throw new Error(`email_preferences: ${preferences.error.message}`);
  }

  const confirmedIds = new Set<string>();
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw new Error(`auth users: ${error.message}`);
    for (const user of data.users) if (user.email_confirmed_at) confirmedIds.add(user.id);
    if (data.users.length < 200) break;
  }

  const { recipients, excluded } = selectAnnouncementRecipients({
    profiles: profiles.data ?? [],
    confirmedIds,
    notificationsOffIds: new Set((settings.data ?? []).map((r) => r.user_id as string)),
    announcementsOffIds: new Set((preferences.data ?? []).map((r) => r.user_id as string)),
  });

  if (dryRun) return { campaign, eligible: recipients.length, excluded, totals: null };

  const totals = await runAnnouncement(recipients, {
    pause: () => new Promise<void>((resolve) => setTimeout(resolve, pauseMs)),
    claim: async (userId) => {
      const { error } = await db
        .from('email_sends')
        .insert({ campaign, user_id: userId, status: 'sending' });
      if (!error) return true;
      if (error.code !== '23505') throw new Error(`email_sends: ${error.message}`);
      // Already recorded this year. Only a clear failure may be tried again.
      const retried = await db
        .from('email_sends')
        .update({ status: 'sending', updated_at: new Date().toISOString() })
        .match({ campaign, user_id: userId, status: 'failed' })
        .select('user_id');
      if (retried.error) throw new Error(`email_sends: ${retried.error.message}`);
      return (retried.data ?? []).length > 0;
    },
    send: async (recipient) => {
      const unsubscribe = unsubscribeUrl(recipient.id, secret, 'announcements');
      const email = await composeEmail({
        to: recipient.email,
        subject: CHRISTMAS_SUBJECT,
        element: React.createElement(ChristmasEmail, {
          name: recipient.full_name || undefined,
          unsubscribeUrl: unsubscribe,
        }),
        unsubscribe,
      });
      return deliverEmail(
        () => resend.emails.send(email, { idempotencyKey: `${campaign}/${recipient.id}` }),
        { idempotent: true }
      );
    },
    finish: async (userId, outcome) => {
      const { error } = await db
        .from('email_sends')
        .update({
          status: outcome.ok ? 'sent' : 'failed',
          resend_id: outcome.ok ? outcome.id : null,
          error: outcome.ok ? null : outcome.error,
          updated_at: new Date().toISOString(),
        })
        .match({ campaign, user_id: userId });
      if (error) throw new Error(`email_sends: ${error.message}`);
    },
  });

  return { campaign, eligible: recipients.length, excluded, totals };
}
