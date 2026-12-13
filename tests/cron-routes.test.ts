import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeSupabase } from './helpers/fake-supabase';

// Nothing here can send: Resend is replaced entirely.
const mocks = vi.hoisted(() => ({ send: vi.fn(), db: { current: null as unknown } }));
vi.mock('resend', () => ({ Resend: class { emails = { send: mocks.send }; } }));
vi.mock('@/utils/supabase/adminClient', () => ({
  adminSupabase: new Proxy({}, { get: (_t, key) => (mocks.db.current as Record<PropertyKey, unknown>)[key] }),
}));

import { GET as reminders } from '@/app/api/cron/route';
import { GET as happyBirthday } from '@/app/api/cron/happy-birthday/route';
import { GET as unsubscribePage, POST as unsubscribe } from '@/app/api/unsubscribe/route';
import { unsubscribeUrl } from '@/lib/email/unsubscribe';

const call = (secret = 'test-secret') =>
  new Request('http://test.local', { headers: { Authorization: `Bearer ${secret}` } });

const tables = () => ({
  profiles: [
    { id: 'on', full_name: 'Olivia', email: 'on@example.com', birthdate: '1990-05-10' },
    { id: 'off', full_name: 'Oscar', email: 'off@example.com', birthdate: '1990-05-10' },
    { id: 'none', full_name: 'Nora', email: 'none@example.com', birthdate: '1990-05-10' },
  ],
  profile_settings: [
    { user_id: 'on', notifications_enabled: true },
    { user_id: 'off', notifications_enabled: false },
  ],
  friends: ['on', 'off', 'none'].flatMap((owner_id) => [
    { owner_id, name: 'Maria', birthday: '2000-05-10' },
    { owner_id, name: 'Swapped', birthday: '2000-10-05' },
    { owner_id, name: 'Yesterday', birthday: '2000-05-09' },
  ]),
});

let db: ReturnType<typeof fakeSupabase>;
const use = (next: ReturnType<typeof fakeSupabase>) => ((mocks.db.current = db = next), next);

beforeEach(() => {
  vi.useFakeTimers({ now: new Date('2026-05-10T01:14:00Z'), toFake: ['Date'] });
  vi.stubEnv('CRON_SECRET', 'test-secret');
  vi.spyOn(console, 'log').mockImplementation(() => {});
  vi.spyOn(console, 'error').mockImplementation(() => {});
  mocks.send.mockReset().mockResolvedValue({ data: { id: 'x' }, error: null });
  use(fakeSupabase(tables()));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const sentTo = () => mocks.send.mock.calls.map(([email]) => email.to);

describe('access', () => {
  it('needs the secret, and a missing secret does not open the door', async () => {
    expect((await reminders(call('wrong'))).status).toBe(401);
    vi.stubEnv('CRON_SECRET', undefined);
    expect((await reminders(call('undefined'))).status).toBe(401);
    expect((await happyBirthday(call('undefined'))).status).toBe(401);
    expect(mocks.send).not.toHaveBeenCalled();
  });
});

describe('birthday reminders', () => {
  it('go only to people with reminders on, and only about today', async () => {
    const res = await reminders(call());
    expect(await res.json()).toMatchObject({ success: true, sent: 1, failed: 0 });
    expect(sentTo()).toEqual(['on@example.com']);

    const [email] = mocks.send.mock.calls[0];
    expect(email.subject).toBe('🎂 Maria has a birthday today');
    expect(email.text).toContain('Hi Olivia, don’t forget');
    expect(email.text).toContain('Maria');
    expect(email.text).toContain('26');
    expect(email.text).toContain('Sunday, May 10, 2026');
    expect(email.text).not.toContain('Swapped');
    expect(email.text).not.toContain('Yesterday');
  });

  it('carry HTML, plain text, an unsubscribe header and a per-day key', async () => {
    await reminders(call());
    const [email, options] = mocks.send.mock.calls[0];
    expect(email.from).toBe('BirthDiary <no-reply@birthdiary.org>');
    expect(email.html).toContain('<html');
    expect(email.html).not.toContain('‌');
    expect(email.headers['List-Unsubscribe']).toBe(`<${unsubscribeUrl('on', 'test-secret')}>`);
    expect(email.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
    expect(options).toEqual({ idempotencyKey: 'birthday-reminder/2026-05-10/on' });
  });

  it('a second run the same day reuses the same key; the next day does not', async () => {
    await reminders(call());
    vi.setSystemTime(new Date('2026-05-10T23:59:00Z'));
    await reminders(call());
    const keys = mocks.send.mock.calls.map(([, o]) => o.idempotencyKey);
    expect(new Set(keys).size).toBe(1);

    vi.setSystemTime(new Date('2027-05-10T01:00:00Z'));
    await reminders(call());
    expect(mocks.send.mock.calls.at(-1)![1].idempotencyKey).toContain('2027-05-10');
  });

  it('a duplicate settings row does not mean a duplicate email', async () => {
    const t = tables();
    t.profile_settings.push({ user_id: 'on', notifications_enabled: true });
    use(fakeSupabase(t));
    await reminders(call());
    expect(mocks.send).toHaveBeenCalledTimes(1);
  });

  it('reports rejected emails and database errors as failures', async () => {
    mocks.send.mockResolvedValue({ data: null, error: { name: 'validation_error', message: 'no', statusCode: 422 } });
    let res = await reminders(call());
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ success: false, sent: 0, failed: 1 });

    use(fakeSupabase(tables(), { failing: ['friends'] }));
    res = await reminders(call());
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ failed: 1 });
  });

  it.each([
    ['2026-02-28T01:00:00Z', 1],
    ['2026-03-01T01:00:00Z', 0],
    ['2028-02-28T01:00:00Z', 0],
    ['2028-02-29T01:00:00Z', 1],
  ])('a February 29 friend on %s -> %i', async (now, count) => {
    vi.setSystemTime(new Date(now));
    use(fakeSupabase({ ...tables(), friends: [{ owner_id: 'on', name: 'Leo', birthday: '2000-02-29' }] }));
    await reminders(call());
    expect(mocks.send).toHaveBeenCalledTimes(count);
  });

  it.each([
    ['2026-12-31T23:59:00Z', '1990-12-31'],
    ['2027-01-01T00:00:00Z', '1990-01-01'],
  ])('around New Year: %s is %s', async (now, birthday) => {
    vi.setSystemTime(new Date(now));
    use(fakeSupabase({ ...tables(), friends: [{ owner_id: 'on', name: 'X', birthday }] }));
    await reminders(call());
    expect(mocks.send).toHaveBeenCalledTimes(1);
  });

  it('never change anyone’s settings', async () => {
    await reminders(call());
    await happyBirthday(call());
    expect(db.writes).toEqual([]);
  });
});

describe('happy-birthday emails', () => {
  it('skip people who opted out', async () => {
    const res = await happyBirthday(call());
    expect(await res.json()).toMatchObject({ birthdaysFound: 2, sent: 2, failed: 0 });
    expect(sentTo()).toEqual(['on@example.com', 'none@example.com']);

    const [email, options] = mocks.send.mock.calls[0];
    expect(email.subject).toBe('🎂 Happy Birthday, Olivia!');
    expect(email.text).toContain('Happy Birthday, Olivia!');
    expect(options.idempotencyKey).toBe('happy-birthday/2026-05-10/on');
  });

  it('send nothing if the opt-out list cannot be read', async () => {
    use(fakeSupabase(tables(), { failing: ['profile_settings'] }));
    expect((await happyBirthday(call())).status).toBe(500);
    expect(mocks.send).not.toHaveBeenCalled();
  });
});

describe('unsubscribe link', () => {
  const link = (id: string) => unsubscribeUrl(id, 'test-secret');

  it('opening it changes nothing; confirming turns emails off', async () => {
    expect((await unsubscribePage(new Request(link('on')))).status).toBe(200);
    expect(db.writes).toEqual([]);

    expect((await unsubscribe(new Request(link('on'), { method: 'POST' }))).status).toBe(200);
    expect(db.writes).toEqual([
      { table: 'profile_settings', kind: 'upsert', values: { user_id: 'on', notifications_enabled: false } },
      { table: 'email_preferences', kind: 'upsert', values: { user_id: 'on', early_reminders: false } },
    ]);
  });

  it('works before the new table exists', async () => {
    use(fakeSupabase(tables(), { missing: ['email_preferences'] }));
    expect((await unsubscribe(new Request(link('on'), { method: 'POST' }))).status).toBe(200);
  });

  it('a news link turns off only news, and cannot be edited into the other kind', async () => {
    const news = unsubscribeUrl('on', 'test-secret', 'announcements');
    expect((await unsubscribe(new Request(news, { method: 'POST' }))).status).toBe(200);
    expect(db.writes).toEqual([{ table: 'email_preferences', kind: 'upsert', values: { user_id: 'on', announcements: false } }]);

    const edited = news.replace('k=announcements', 'k=birthdays');
    expect((await unsubscribe(new Request(edited, { method: 'POST' }))).status).toBe(400);
  });

  it('never claims success if a news opt-out could not be saved', async () => {
    use(fakeSupabase(tables(), { missing: ['email_preferences'] }));
    const news = unsubscribeUrl('on', 'test-secret', 'announcements');
    expect((await unsubscribe(new Request(news, { method: 'POST' }))).status).toBe(500);
  });

  it('keeps the personal link private', async () => {
    const res = await unsubscribePage(new Request(link('on')));
    expect(res.headers.get('referrer-policy')).toBe('no-referrer');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('content-security-policy')).toContain("frame-ancestors 'none'");
  });

  it('a forged or edited link is refused', async () => {
    const forged = link('on').replace('u=on', 'u=off');
    expect((await unsubscribe(new Request(forged, { method: 'POST' }))).status).toBe(400);
    expect((await unsubscribe(new Request('http://x/api/unsubscribe?u=on', { method: 'POST' }))).status).toBe(400);
    expect(db.writes).toEqual([]);
  });
});

describe('early reminders, 3 days ahead', () => {
  type Friend = { owner_id: string; name: string; birthday: string };
  const setup = (friends: Friend[], extra: Record<string, Record<string, unknown>[]> = {}, options = {}) =>
    use(fakeSupabase({ ...tables(), friends, email_preferences: [{ user_id: 'on', early_reminders: true }], ...extra }, options));
  const f = (name: string, birthday: string, owner_id = 'on') => ({ owner_id, name, birthday });
  const early = () => mocks.send.mock.calls.filter(([, o]) => o.idempotencyKey.startsWith('early-reminder/'));

  it('only exactly 3 days before', async () => {
    setup([f('Two', '2000-05-12'), f('Maria', '2000-05-13'), f('Four', '2000-05-14')]);
    expect(await (await reminders(call())).json()).toMatchObject({ success: true, sent: 0, earlySent: 1 });

    const [email, options] = early()[0];
    expect(email.subject).toBe('🎉 Coming Soon! Maria’s birthday is in 3 days');
    expect(email.text.replace(/\s+/g, ' ')).toContain('Maria’s birthday is coming up in just 3 days. Don’t forget to make it special!');
    expect(email.text).toContain('turns 26 on Wednesday, May 13');
    expect(email.text).not.toMatch(/Two|Four/);
    expect(email.headers['List-Unsubscribe-Post']).toBe('List-Unsubscribe=One-Click');
    expect(options.idempotencyKey).toBe('early-reminder/2026-05-10/on');
  });

  it('groups several friends into one email', async () => {
    setup([f('Maria', '2000-05-13'), f('Nikos', '1990-05-13'), f('Eleni', '1980-05-13')]);
    await reminders(call());
    expect(early()).toHaveLength(1);
    expect(early()[0][0].subject).toBe('🎉 Coming Soon! Maria and 2 others have birthdays in 3 days');
    for (const name of ['Maria', 'Nikos', 'Eleni']) expect(early()[0][0].text).toContain(name);
  });

  it.each([
    ['2026-12-29T01:00:00Z', '1990-01-01', 1],
    ['2026-12-30T01:00:00Z', '1990-01-02', 1],
    ['2026-12-28T01:00:00Z', '1990-01-01', 0],
    ['2027-02-25T01:00:00Z', '2000-02-29', 1], // celebrated Feb 28
    ['2027-02-26T01:00:00Z', '2000-02-29', 0],
    ['2028-02-25T01:00:00Z', '2000-02-29', 0],
    ['2028-02-26T01:00:00Z', '2000-02-29', 1], // leap year: Feb 29
    ['2028-02-27T01:00:00Z', '1990-03-01', 1], // across Feb 29
    ['2026-02-26T01:00:00Z', '1990-03-01', 1],
  ])('on %s for a birthday of %s -> %i', async (now, birthday, count) => {
    vi.setSystemTime(new Date(now));
    setup([f('X', birthday)]);
    await reminders(call());
    expect(early()).toHaveLength(count);
  });

  it('the year and age are next year’s across New Year', async () => {
    vi.setSystemTime(new Date('2026-12-30T01:00:00Z'));
    setup([f('X', '2000-01-02')]);
    await reminders(call());
    expect(early()[0][0].text).toContain('turns 27 on Saturday, January 2');
  });

  it('nobody gets one without choosing it', async () => {
    const friends = ['on', 'off', 'none'].map((id) => f('Maria', '2000-05-13', id));
    setup(friends, { email_preferences: [] });
    await reminders(call());
    setup(friends, { email_preferences: [{ user_id: 'on', early_reminders: false }] });
    await reminders(call());
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it('is independent of the on-the-day choice', async () => {
    setup([f('Today', '2000-05-10', 'none'), f('Soon', '2000-05-13', 'none')], {
      email_preferences: [{ user_id: 'none', early_reminders: true }],
    });
    await reminders(call());
    expect(mocks.send).toHaveBeenCalledTimes(1);
    expect(early()).toHaveLength(1);
  });

  it('both emails can go out on one day, each with its own key', async () => {
    setup([f('Today', '2000-05-10'), f('Soon', '2000-05-13')]);
    expect(await (await reminders(call())).json()).toMatchObject({ sent: 1, earlySent: 1 });
    await reminders(call());
    expect(new Set(mocks.send.mock.calls.map(([, o]) => o.idempotencyKey)).size).toBe(2);
  });

  it('a duplicate run that Resend refuses is not a failure', async () => {
    setup([f('Soon', '2000-05-13')]);
    mocks.send.mockResolvedValue({ data: null, error: { name: 'invalid_idempotent_request', message: 'x', statusCode: 409 } });
    expect((await reminders(call())).status).toBe(200);
  });

  it('a rejected early email is reported, and does not stop the others', async () => {
    setup([f('Soon', '2000-05-13')]);
    mocks.send.mockResolvedValue({ data: null, error: { name: 'validation_error', message: 'no', statusCode: 422 } });
    const res = await reminders(call());
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ earlySent: 0, failed: 1 });
  });

  it('today’s reminders still go out if the new table is missing or broken', async () => {
    setup([f('Today', '2000-05-10')], {}, { missing: ['email_preferences'] });
    expect(await (await reminders(call())).json()).toMatchObject({ success: true, sent: 1, failed: 0 });

    setup([f('Today', '2000-05-10')], {}, { failing: ['email_preferences'] });
    const res = await reminders(call());
    expect(res.status).toBe(500);
    expect(await res.json()).toMatchObject({ sent: 1, failed: 1 });
  });
});
