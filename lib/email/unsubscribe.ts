import { createHmac, timingSafeEqual } from 'node:crypto';
import { APP_URL } from './EmailLayout';

// Personal unsubscribe links. The token proves the link came from an email
// we sent to that user, so it works without signing in, and nobody can
// switch off someone else's emails by guessing their id. All it can ever
// do is turn emails off.

/** What the link turns off: birthday emails, or product news. */
export type UnsubscribeKind = 'birthdays' | 'announcements';

function token(userId: string, kind: UnsubscribeKind, secret: string) {
  return createHmac('sha256', secret)
    .update(`unsubscribe:${kind}:${userId}`)
    .digest('base64url');
}

export function unsubscribeUrl(
  userId: string,
  secret: string,
  kind: UnsubscribeKind = 'birthdays'
) {
  const query = new URLSearchParams({ u: userId, k: kind, t: token(userId, kind, secret) });
  return `${APP_URL}/api/unsubscribe?${query}`;
}

/** The user and kind a link is for, or null if it is not one of ours. */
export function readUnsubscribeLink(url: string, secret?: string) {
  const params = new URL(url).searchParams;
  const userId = params.get('u');
  const kind = params.get('k');
  const given = params.get('t');

  if (!secret || !userId || !given) return null;
  if (kind !== 'birthdays' && kind !== 'announcements') return null;

  const expected = Buffer.from(token(userId, kind, secret));
  const actual = Buffer.from(given);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;

  return { userId, kind: kind as UnsubscribeKind };
}
