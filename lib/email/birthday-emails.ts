import { daysUntilNextBirthday, isBirthdayOn, parseDateOnly, type DateOnly } from '../birthdays';

// ---------------------------------------------------------------------
// Who gets an email
// ---------------------------------------------------------------------

export type ProfileRow = {
  id: string;
  full_name: string | null;
  email: string | null;
  birthdate: string | null;
};

export type FriendRow = {
  name: string;
  birthday: string | null;
};

/**
 * Users who should get a "happy birthday" email today: it is their
 * birthday, they have an email address, and they have not switched
 * notifications off. A user with no settings row yet has never opted
 * out, so they are included (the app creates that row as "enabled").
 */
export function selectHappyBirthdayRecipients<T extends ProfileRow>(
  profiles: T[],
  optedOutUserIds: Iterable<string>,
  today: DateOnly
): (T & { email: string })[] {
  const optedOut = new Set(optedOutUserIds);

  return profiles.filter((profile): profile is T & { email: string } => {
    if (!profile.email) return false;
    if (optedOut.has(profile.id)) return false;

    const birthdate = parseDateOnly(profile.birthdate);
    return birthdate !== null && isBirthdayOn(birthdate, today);
  });
}

/** The friends whose birthday is celebrated on `today`. */
export function selectFriendsWithBirthdayOn<T extends FriendRow>(
  friends: T[],
  today: DateOnly
): (T & { birthday: string })[] {
  return friends.filter((friend): friend is T & { birthday: string } => {
    const birthday = parseDateOnly(friend.birthday);
    return birthday !== null && isBirthdayOn(birthday, today);
  });
}

/** How many days ahead the early reminder goes out. */
export const EARLY_REMINDER_DAYS = 3;

/** The friends whose next birthday is exactly `days` days after `today`. */
export function selectFriendsWithBirthdayIn<T extends FriendRow>(
  friends: T[],
  days: number,
  today: DateOnly
): (T & { birthday: string })[] {
  return friends.filter((friend): friend is T & { birthday: string } => {
    const birthday = parseDateOnly(friend.birthday);
    return birthday !== null && daysUntilNextBirthday(birthday, today) === days;
  });
}

// ---------------------------------------------------------------------
// Sending
// ---------------------------------------------------------------------

/** The shape `resend.emails.send()` resolves to. */
export type EmailSendResponse = {
  data: { id?: string } | null;
  error: { name?: string; message?: string; statusCode?: number | null } | null;
};

export type EmailOutcome =
  | { ok: true; id: string | null; duplicate?: true }
  | { ok: false; error: string };

type DeliverOptions = {
  /** Wait before the single retry after a rate-limit response. */
  retryDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
  /**
   * Set when the send carries an idempotency key. Temporary failures (the
   * request may or may not have got through) are then safe to retry, since
   * Resend will not deliver the same key twice.
   */
  idempotent?: boolean;
};

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function isRateLimited(error: NonNullable<EmailSendResponse['error']>) {
  return error.statusCode === 429 || error.name === 'rate_limit_exceeded';
}

function isTemporary(error: NonNullable<EmailSendResponse['error']>) {
  return (
    (error.statusCode ?? 0) >= 500 ||
    error.name === 'application_error' || // how the SDK reports a network failure
    error.name === 'internal_server_error'
  );
}

/** Resend saw this idempotency key already: the email is sent or on its way. */
function isDuplicate(error: NonNullable<EmailSendResponse['error']>) {
  return (
    error.name === 'invalid_idempotent_request' ||
    error.name === 'concurrent_idempotent_requests'
  );
}

function describe(error: NonNullable<EmailSendResponse['error']>) {
  return [error.name, error.message].filter(Boolean).join(': ') || 'Unknown email error';
}

/**
 * Runs one send and reports whether the email provider accepted it.
 *
 * Resend does not throw when a request is rejected: it resolves with
 * `{ data: null, error }`. So a send only counts as successful when the
 * response has no error. Thrown errors (e.g. network failures) are
 * reported as failures too, never re-thrown, so one bad address cannot
 * stop the rest of a batch. A rate-limit rejection is retried once.
 */
export async function deliverEmail(
  send: () => Promise<EmailSendResponse>,
  { retryDelayMs = 1000, sleep = defaultSleep, idempotent = false }: DeliverOptions = {}
): Promise<EmailOutcome> {
  for (let attempt = 1; attempt <= 2; attempt++) {
    let response: EmailSendResponse;

    try {
      response = await send();
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Unknown email error' };
    }

    if (!response.error) {
      return { ok: true, id: response.data?.id ?? null };
    }

    if (idempotent && isDuplicate(response.error)) {
      return { ok: true, id: null, duplicate: true };
    }

    if (
      attempt === 1 &&
      (isRateLimited(response.error) || (idempotent && isTemporary(response.error)))
    ) {
      await sleep(retryDelayMs);
      continue;
    }

    return { ok: false, error: describe(response.error) };
  }

  // Unreachable: the second attempt always returns.
  return { ok: false, error: 'Unknown email error' };
}
