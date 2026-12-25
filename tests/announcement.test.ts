import { createElement } from 'react';
import { describe, expect, it, vi } from 'vitest';
import ProductUpdateEmail from '@/emails/ProductUpdateEmail';
import { runAnnouncement, selectAnnouncementRecipients } from '@/lib/email/announcement';
import { composeEmail } from '@/lib/email/compose';

const person = (id: string, email: string | null = `${id}@real.org`) => ({ id, email, full_name: id });

describe('who gets an announcement', () => {
  it('leaves out everyone who should be left out', () => {
    const profiles = [
      person('ok'),
      person('news-off'),
      person('mail-off'),
      person('unconfirmed'),
      person('no-email', null),
      person('throwaway', 'x@mailinator.com'),
      person('same', ' OK@real.org '),
    ];
    const { recipients, excluded } = selectAnnouncementRecipients({
      profiles,
      confirmedIds: new Set(profiles.map((p) => p.id).filter((id) => id !== 'unconfirmed')),
      notificationsOffIds: new Set(['mail-off']),
      announcementsOffIds: new Set(['news-off']),
    });
    expect(recipients.map((r) => r.id)).toEqual(['ok']);
    expect(excluded).toEqual({ noEmail: 1, unconfirmed: 1, optedOut: 2, throwaway: 1, duplicate: 1 });
  });
});

describe('sending it', () => {
  const people = ['a', 'b', 'c', 'd', 'e'].map((id) => ({ id, email: `${id}@real.org`, full_name: id }));
  const setup = () => {
    const handled = new Set<string>();
    return {
      claim: vi.fn(async (id: string) => !handled.has(id) && !!handled.add(id)),
      send: vi.fn(async () => ({ ok: true as const, id: 'x' })),
      finish: vi.fn(async () => {}),
      pause: async () => {},
    };
  };

  it('a second run sends nothing', async () => {
    const deps = setup();
    expect(await runAnnouncement(people, deps)).toEqual({ sent: 5, alreadyHandled: 0, failed: 0, notReached: 0 });
    expect(await runAnnouncement(people, deps)).toEqual({ sent: 0, alreadyHandled: 5, failed: 0, notReached: 0 });
    expect(deps.send).toHaveBeenCalledTimes(5);
  });

  it('records it before sending, so a crash can never send twice', async () => {
    const deps = setup();
    deps.send.mockRejectedValueOnce(new Error('crash'));
    await expect(runAnnouncement(people, deps)).rejects.toThrow('crash');
    expect(await runAnnouncement(people, deps)).toMatchObject({ sent: 4, alreadyHandled: 1 });
  });

  it('stops after 3 failures in a row', async () => {
    const deps = { ...setup(), send: vi.fn(async () => ({ ok: false as const, error: 'no' })) };
    expect(await runAnnouncement(people, deps)).toEqual({ sent: 0, alreadyHandled: 0, failed: 3, notReached: 2 });
  });
});

describe('what it says', () => {
  const build = (earlyReminders?: boolean) =>
    composeEmail({
      to: 'a@real.org',
      subject: 's',
      element: createElement(ProductUpdateEmail, { name: 'Maria', unsubscribeUrl: 'https://x/u', earlyReminders }),
      unsubscribe: 'https://x/u',
    });

  it('mentions early reminders only when told they are released', async () => {
    expect((await build()).text).not.toContain('3 days before');
    expect((await build(true)).text).toContain('3 days before');
  });

  it('says BirthDiary is for everyone', async () => {
    const { text } = await build(true);
    expect(text).toContain('BirthDiary is for everyone');
    expect(text).toContain('Hey Maria!');
    expect(text).toContain('check your saved birthdays');
  });

  it('has the button, an unsubscribe link, a picture with alt text and nothing that tracks', async () => {
    const { html, text } = await build();
    expect(text).toContain('Explore the New BirthDiary');
    expect(html).toContain('https://x/u');
    const images = html.match(/<img[^>]*>/g)!;
    expect(images).toHaveLength(1);
    expect(images[0]).toContain('alt="Meet the new BirthDiary');
    expect(html).toContain('prefers-reduced-motion');
  });
});
