import type { EmailOutcome } from './birthday-emails';

// The rules for a one-off announcement, kept apart from the database and
// Resend so they can be tested. scripts/send-announcement.ts does the rest.

export type Recipient = { id: string; email: string; full_name: string | null };

// Addresses people use to try a site once. Mail to them bounces, which
// hurts delivery to everyone else.
const THROWAWAY =
  /@(.+\.)?(mailinator\.com|0tires\.com|yopmail\.com|guerrillamail\.com|10minutemail\.com|tempmail\.com|temp-mail\.org|example\.com|test\.com)$/i;

/** Who may get an announcement, and how many were left out and why. */
export function selectAnnouncementRecipients({
  profiles,
  confirmedIds,
  notificationsOffIds,
  announcementsOffIds,
}: {
  profiles: { id: string; email: string | null; full_name: string | null }[];
  confirmedIds: Set<string>;
  notificationsOffIds: Set<string>;
  announcementsOffIds: Set<string>;
}) {
  const recipients: Recipient[] = [];
  const excluded = { noEmail: 0, unconfirmed: 0, optedOut: 0, throwaway: 0, duplicate: 0 };
  const seen = new Set<string>();

  for (const { id, email, full_name } of profiles) {
    const address = email?.trim().toLowerCase();

    if (!address) excluded.noEmail++;
    // Someone who turned birthday emails off does not want news either.
    else if (announcementsOffIds.has(id) || notificationsOffIds.has(id)) excluded.optedOut++;
    else if (!confirmedIds.has(id)) excluded.unconfirmed++;
    else if (THROWAWAY.test(address)) excluded.throwaway++;
    else if (seen.has(address)) excluded.duplicate++;
    else {
      seen.add(address);
      recipients.push({ id, email: address, full_name });
    }
  }

  return { recipients, excluded };
}

/**
 * Sends to each recipient once. `claim` records "about to send" in the
 * database first and says whether this run may send, so a second run, or a
 * run after a crash, skips everyone already handled.
 */
export async function runAnnouncement(
  recipients: Recipient[],
  {
    claim,
    send,
    finish,
    pause,
  }: {
    claim: (userId: string) => Promise<boolean>;
    send: (recipient: Recipient) => Promise<EmailOutcome>;
    finish: (userId: string, outcome: EmailOutcome) => Promise<void>;
    pause: () => Promise<void>;
  }
) {
  const totals = { sent: 0, alreadyHandled: 0, failed: 0 };
  let failuresInARow = 0;

  for (const recipient of recipients) {
    // Something is wrong beyond one address: stop and look.
    if (failuresInARow >= 3) break;

    if (!(await claim(recipient.id))) {
      totals.alreadyHandled++;
      continue;
    }

    const outcome = await send(recipient);
    await finish(recipient.id, outcome);

    if (outcome.ok) {
      totals.sent++;
      failuresInARow = 0;
    } else {
      totals.failed++;
      failuresInARow++;
    }

    await pause();
  }

  const notReached =
    recipients.length - totals.sent - totals.alreadyHandled - totals.failed;
  return { ...totals, notReached };
}
