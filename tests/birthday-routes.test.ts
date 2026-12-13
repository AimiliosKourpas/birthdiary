import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeSupabase } from './helpers/fake-supabase';

let db: ReturnType<typeof fakeSupabase>;
vi.mock('@/utils/supabase/server', () => ({ createClient: async () => db }));
vi.mock('@/utils/supabase/adminClient', () => ({
  adminSupabase: { from: (table: string) => db.from(table) },
}));

import { POST as addFriend } from '@/app/api/friends/add/route';
import { POST as updateFriend } from '@/app/api/friends/update/route';
import { POST as updateProfile } from '@/app/api/profile/update/route';
import { GET as getNotifications, POST as saveNotifications } from '@/app/api/profile/notifications/route';

const post = (body: unknown) =>
  new Request('http://test.local', { method: 'POST', body: JSON.stringify(body) });

beforeEach(() => {
  db = fakeSupabase({
    profiles: [
      { id: '00000000-0000-4000-8000-0000000000a1', full_name: 'Robin', birthdate: '2000-05-10' },
      { id: '00000000-0000-4000-8000-0000000000a2', full_name: 'No Date', birthdate: null },
      { id: '00000000-0000-4000-8000-0000000000a3', full_name: 'Stamp', birthdate: '2000-05-10T00:00:00+00:00' },
    ],
  });
});

const savedBirthday = () => (db.writes[0]?.values as { birthday?: string })?.birthday;

describe('saving birthdays stores exactly the date sent', () => {
  it.each(['2000-05-10', '2000-10-05', '2004-02-29', '1999-12-31', '2000-01-01'])(
    'adding and editing a friend born %s',
    async (birthday) => {
      expect((await addFriend(post({ name: 'A', birthday }))).status).toBe(200);
      expect((await updateFriend(post({ friendId: 1, name: 'A', birthday }))).status).toBe(200);
      expect(db.writes.map((w) => (w.values as { birthday: string }).birthday)).toEqual([birthday, birthday]);
    }
  );

  it('the profile birthdate', async () => {
    await updateProfile(post({ full_name: 'Me', birthdate: '2000-05-10' }));
    expect(db.writes[0].values).toEqual({ full_name: 'Me', birthdate: '2000-05-10' });
  });

  it('a friend added from search copies the profile date, even from a timestamp', async () => {
    await addFriend(post({ linkedProfileId: '00000000-0000-4000-8000-0000000000a1' }));
    expect(savedBirthday()).toBe('2000-05-10');

    db.writes.length = 0;
    await addFriend(post({ linkedProfileId: '00000000-0000-4000-8000-0000000000a3' }));
    expect(savedBirthday()).toBe('2000-05-10');
  });
});

describe('wrong dates are refused and nothing is written', () => {
  // '10/05/2000' matters most: Postgres would quietly store October 5th.
  it.each(['10/05/2000', '05/10/2000', '2001-02-29', '2000-13-01', '2999-01-01', '0020-05-10', '2000-05-10T22:00:00Z', 12])(
    '%s',
    async (birthday) => {
      expect((await addFriend(post({ name: 'A', birthday }))).status).toBe(400);
      expect((await updateFriend(post({ friendId: 1, name: 'A', birthday }))).status).toBe(400);
      expect((await updateProfile(post({ full_name: 'A', birthdate: birthday }))).status).toBe(400);
      expect(db.writes).toEqual([]);
    }
  );

  it('a searched person without a birthday gets a clear message', async () => {
    const res = await addFriend(post({ linkedProfileId: '00000000-0000-4000-8000-0000000000a2' }));
    expect(res.status).toBe(400);
    expect((await res.json()).error).toMatch(/hasn’t added their birthday/);
  });
});

describe('reading the notification setting', () => {
  it('never creates or changes a row for someone who has none', async () => {
    const res = await getNotifications();
    expect(await res.json()).toEqual({ notifications_enabled: false, configured: false, early_reminders: false });
    expect(db.writes).toEqual([]);
  });

  it('reports the saved choice', async () => {
    db = fakeSupabase({ profile_settings: [{ user_id: 'me', notifications_enabled: true }] });
    expect(await (await getNotifications()).json()).toEqual({ notifications_enabled: true, configured: true, early_reminders: false });
    expect(db.writes).toEqual([]);
  });

  it('does not offer early reminders until the table exists', async () => {
    db = fakeSupabase({}, { missing: ['email_preferences'] });
    expect(await (await getNotifications()).json()).toEqual({ notifications_enabled: false, configured: false, early_reminders: null });
  });

  it('saves each choice without touching the other', async () => {
    await saveNotifications(post({ early_reminders: true }));
    expect(db.writes).toEqual([{ table: 'email_preferences', kind: 'upsert', values: { user_id: 'me', early_reminders: true } }]);

    db.writes.length = 0;
    await saveNotifications(post({ enabled: false }));
    expect(db.writes).toEqual([{ table: 'profile_settings', kind: 'upsert', values: { user_id: 'me', notifications_enabled: false } }]);
  });
});
