import { createElement } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Resend } from 'resend';
import ChristmasEmail from '@/emails/ChristmasEmail';
import { composeEmail } from '@/lib/email/compose';
import { sendChristmas } from '@/lib/email/seasonal';

// The route test must never reach a real database or Resend.
vi.mock('@/utils/supabase/adminClient', () => ({ adminSupabase: {} }));
vi.mock('resend', () => ({ Resend: class { emails = { send: vi.fn() }; } }));

// An in-memory database with just what sendChristmas uses, including a
// unique (campaign, user_id) key on email_sends like the real table.
function fakeDb() {
  const tables: Record<string, Record<string, unknown>[]> = {
    profiles: ['ok', 'news-off', 'mail-off', 'unconfirmed'].map((id) => ({
      id,
      email: `${id}@real.org`,
      full_name: id,
    })),
    profile_settings: [{ user_id: 'mail-off', notifications_enabled: false }],
    email_preferences: [{ user_id: 'news-off', announcements: false }],
    email_sends: [],
  };
  const users = ['ok', 'news-off', 'mail-off', 'unconfirmed'].map((id) => ({
    id,
    email_confirmed_at: id === 'unconfirmed' ? null : '2026-01-01',
  }));

  function from(table: string) {
    const rows = tables[table];
    let filters: Record<string, unknown> = {};
    let pending: Record<string, unknown> | null = null;
    const matching = () =>
      rows.filter((r) => Object.entries(filters).every(([k, v]) => r[k] === v));
    const query = {
      select: () => query,
      eq: (k: string, v: unknown) => ((filters[k] = v), query),
      match: (m: Record<string, unknown>) => ((filters = { ...filters, ...m }), query),
      update: (values: Record<string, unknown>) => ((pending = values), query),
      insert: async (row: Record<string, unknown>) => {
        if (rows.some((r) => r.campaign === row.campaign && r.user_id === row.user_id)) {
          return { error: { code: '23505', message: 'duplicate' } };
        }
        rows.push({ ...row });
        return { error: null };
      },
      then: (resolve: (v: unknown) => unknown) => {
        const hit = matching();
        if (pending) for (const r of hit) Object.assign(r, pending);
        return Promise.resolve({ data: hit, error: null }).then(resolve);
      },
    };
    return query;
  }

  return {
    tables,
    db: {
      from,
      auth: { admin: { listUsers: async () => ({ data: { users }, error: null }) } },
    } as unknown as SupabaseClient,
  };
}

const fakeResend = () => {
  const send = vi.fn(async (_email: { to: string }) => ({ data: { id: 'r1' }, error: null }));
  return { send, resend: { emails: { send } } as unknown as Resend };
};

describe('the Christmas greeting', () => {
  it('goes only to confirmed people who did not opt out, once a year', async () => {
    const { db, tables } = fakeDb();
    const { send, resend } = fakeResend();
    const run = () => sendChristmas({ db, resend, secret: 's', year: 2026, pauseMs: 0 });

    const first = await run();
    expect(first.eligible).toBe(1);
    expect(first.excluded).toMatchObject({ optedOut: 2, unconfirmed: 1 });
    expect(first.totals).toMatchObject({ sent: 1, failed: 0 });
    expect(send.mock.calls.map(([email]) => email.to)).toEqual(['ok@real.org']);
    expect(tables.email_sends).toMatchObject([{ campaign: 'christmas-2026', status: 'sent' }]);

    expect((await run()).totals).toMatchObject({ sent: 0, alreadyHandled: 1 });
    expect(send).toHaveBeenCalledTimes(1);

    // Next year is a new greeting.
    await sendChristmas({ db, resend, secret: 's', year: 2027, pauseMs: 0 });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('a dry run sends and records nothing', async () => {
    const { db, tables } = fakeDb();
    const { send, resend } = fakeResend();
    const result = await sendChristmas({ db, resend, secret: 's', year: 2026, dryRun: true });
    expect(result).toMatchObject({ eligible: 1, totals: null });
    expect(send).not.toHaveBeenCalled();
    expect(tables.email_sends).toEqual([]);
  });

  it('says Merry Christmas with a name and an unsubscribe link', async () => {
    const { html, text, headers } = await composeEmail({
      to: 'a@real.org',
      subject: 's',
      element: createElement(ChristmasEmail, { name: 'Maria', unsubscribeUrl: 'https://x/u' }),
      unsubscribe: 'https://x/u',
    });
    expect(text).toContain('Merry Christmas!');
    expect(text).toContain('Hey Maria!');
    expect(html).toContain('https://x/u');
    expect(headers['List-Unsubscribe']).toBe('<https://x/u>');
  });
});

describe('the Christmas cron job', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
  });

  it('needs the secret and does nothing on other days', async () => {
    vi.stubEnv('CRON_SECRET', 'test-secret');
    const { GET } = await import('@/app/api/cron/christmas/route');
    const call = (secret: string) =>
      GET(new Request('http://t', { headers: { Authorization: `Bearer ${secret}` } }));

    expect((await call('wrong')).status).toBe(401);

    vi.useFakeTimers({ now: new Date('2026-12-24T09:00:00Z'), toFake: ['Date'] });
    expect(await (await call('test-secret')).json()).toEqual({ skipped: 'not Christmas Day' });
  });
});
