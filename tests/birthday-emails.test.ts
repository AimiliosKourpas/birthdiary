import { describe, expect, it, vi } from 'vitest';
import {
  deliverEmail,
  selectFriendsWithBirthdayOn,
  selectHappyBirthdayRecipients,
  type EmailSendResponse,
} from '@/lib/email/birthday-emails';

const today = { year: 2026, month: 5, day: 10 };

const profile = (id: string, birthdate: string | null, email: string | null = `${id}@example.com`) => ({
  id,
  full_name: id,
  email,
  birthdate,
});

const ids = (rows: { id: string }[]) => rows.map((row) => row.id);

describe('selectHappyBirthdayRecipients (notification behavior)', () => {
  const profiles = [
    profile('birthday-on', '1990-05-10'),
    profile('birthday-off', '1991-05-10'),
    profile('birthday-no-settings', '1992-05-10'),
    profile('not-today', '1990-05-11'),
    profile('no-email', '1990-05-10', null),
    profile('no-birthdate', null),
    profile('bad-birthdate', 'unknown'),
  ];

  it('skips users who turned notifications off', () => {
    const recipients = selectHappyBirthdayRecipients(profiles, ['birthday-off'], today);

    expect(ids(recipients)).not.toContain('birthday-off');
  });

  it('includes users with notifications on and users with no settings row', () => {
    const recipients = selectHappyBirthdayRecipients(profiles, ['birthday-off'], today);

    expect(ids(recipients)).toEqual(['birthday-on', 'birthday-no-settings']);
  });

  it('never selects users without an email, without a birthdate, or on another day', () => {
    const recipients = selectHappyBirthdayRecipients(profiles, [], today);

    expect(ids(recipients)).toEqual(['birthday-on', 'birthday-off', 'birthday-no-settings']);
  });

  it('opting out wins even when it is the only birthday today', () => {
    expect(selectHappyBirthdayRecipients([profile('a', '1990-05-10')], ['a'], today)).toEqual([]);
  });

  it('sends to Feb 29 birthdays on Feb 28 in non-leap years only', () => {
    const leapling = [profile('leap', '2000-02-29')];

    expect(ids(selectHappyBirthdayRecipients(leapling, [], { year: 2026, month: 2, day: 28 }))).toEqual(['leap']);
    expect(selectHappyBirthdayRecipients(leapling, [], { year: 2026, month: 3, day: 1 })).toEqual([]);
    expect(selectHappyBirthdayRecipients(leapling, [], { year: 2028, month: 2, day: 28 })).toEqual([]);
    expect(ids(selectHappyBirthdayRecipients(leapling, [], { year: 2028, month: 2, day: 29 }))).toEqual(['leap']);
  });
});

describe('selectFriendsWithBirthdayOn', () => {
  const friends = [
    { name: 'Today', birthday: '1990-05-10' },
    { name: 'Tomorrow', birthday: '1990-05-11' },
    { name: 'Same day other month', birthday: '1990-06-10' },
    { name: 'Missing', birthday: null },
    { name: 'Leap', birthday: '2000-02-29' },
  ];

  it('keeps only friends whose birthday is today', () => {
    expect(selectFriendsWithBirthdayOn(friends, today).map((f) => f.name)).toEqual(['Today']);
  });

  it('reminds about Feb 29 friends on Feb 28 of a non-leap year', () => {
    const feb28 = { year: 2026, month: 2, day: 28 };
    expect(selectFriendsWithBirthdayOn(friends, feb28).map((f) => f.name)).toEqual(['Leap']);
  });

  it('returns nothing when nobody has a birthday', () => {
    expect(selectFriendsWithBirthdayOn(friends, { year: 2026, month: 8, day: 1 })).toEqual([]);
  });
});

describe('deliverEmail (Resend error handling)', () => {
  const accepted: EmailSendResponse = { data: { id: 'email_123' }, error: null };
  const rejected: EmailSendResponse = {
    data: null,
    error: { name: 'validation_error', message: 'Invalid `to` field', statusCode: 422 },
  };
  const rateLimited: EmailSendResponse = {
    data: null,
    error: { name: 'rate_limit_exceeded', message: 'Too many requests', statusCode: 429 },
  };
  const noWait = { sleep: async () => {} };

  it('reports success only when the provider accepted the request', async () => {
    const outcome = await deliverEmail(async () => accepted, noWait);

    expect(outcome).toEqual({ ok: true, id: 'email_123' });
  });

  it('reports a failure when Resend resolves with an error instead of throwing', async () => {
    const send = vi.fn(async () => rejected);
    const outcome = await deliverEmail(send, noWait);

    expect(outcome).toEqual({ ok: false, error: 'validation_error: Invalid `to` field' });
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('reports a failure when the send throws, without re-throwing', async () => {
    const outcome = await deliverEmail(async () => {
      throw new Error('network down');
    }, noWait);

    expect(outcome).toEqual({ ok: false, error: 'network down' });
  });

  it('retries once after a rate-limit response and succeeds', async () => {
    const send = vi.fn<() => Promise<EmailSendResponse>>()
      .mockResolvedValueOnce(rateLimited)
      .mockResolvedValueOnce(accepted);
    const sleep = vi.fn(async () => {});

    const outcome = await deliverEmail(send, { sleep, retryDelayMs: 1000 });

    expect(outcome).toEqual({ ok: true, id: 'email_123' });
    expect(send).toHaveBeenCalledTimes(2);
    expect(sleep).toHaveBeenCalledWith(1000);
  });

  it('gives up after one retry if still rate limited', async () => {
    const send = vi.fn(async () => rateLimited);
    const outcome = await deliverEmail(send, noWait);

    expect(outcome.ok).toBe(false);
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('counts only accepted emails as sent across a batch', async () => {
    const responses = [accepted, rejected, accepted, rejected];
    let sent = 0;
    let failed = 0;

    for (const response of responses) {
      const outcome = await deliverEmail(async () => response, noWait);
      if (outcome.ok) sent++;
      else failed++;
    }

    expect({ sent, failed }).toEqual({ sent: 2, failed: 2 });
  });

  describe('with an idempotency key', () => {
    const options = { ...noWait, idempotent: true };
    const error = (name: string, statusCode: number | null): EmailSendResponse => ({
      data: null,
      error: { name, message: name, statusCode },
    });

    it.each([
      ['application_error', null],
      ['internal_server_error', 500],
    ])('retries a temporary %s once', async (name, status) => {
      const send = vi.fn<() => Promise<EmailSendResponse>>()
        .mockResolvedValueOnce(error(name, status))
        .mockResolvedValueOnce(accepted);
      expect((await deliverEmail(send, options)).ok).toBe(true);
      expect(send).toHaveBeenCalledTimes(2);
    });

    it('counts an already-sent email as done, not as a failure', async () => {
      const outcome = await deliverEmail(async () => error('invalid_idempotent_request', 409), options);
      expect(outcome).toEqual({ ok: true, id: null, duplicate: true });
    });

    it('does not retry a temporary error without a key', async () => {
      const send = vi.fn(async () => error('application_error', null));
      expect((await deliverEmail(send, noWait)).ok).toBe(false);
      expect(send).toHaveBeenCalledTimes(1);
    });
  });
});
