import type { ReactElement } from 'react';
import { render } from '@react-email/components';

/** The one sender identity. Keep it stable: inboxes learn to trust it. */
export const FROM = 'BirthDiary <no-reply@birthdiary.org>';

/** Everything Resend needs for one email, with HTML and plain-text versions. */
export async function composeEmail({
  to,
  subject,
  element,
  unsubscribe,
}: {
  to: string;
  subject: string;
  element: ReactElement;
  unsubscribe: string;
}) {
  const [html, text] = await Promise.all([
    render(element),
    render(element, {
      plainText: true,
      htmlToTextOptions: {
        selectors: [
          { selector: 'img', format: 'skip' },
          { selector: '[data-skip-in-text=true]', format: 'skip' },
          // The default prints headings IN CAPITALS, which reads as shouting.
          { selector: 'h1', options: { uppercase: false } },
        ],
      },
    }),
  ]);

  // An address people can actually reply to, once one exists.
  const replyTo = process.env.EMAIL_REPLY_TO;

  return {
    from: FROM,
    to,
    // Names come from users: keep the subject to one sensible line.
    subject: subject.replace(/\s+/g, ' ').trim().slice(0, 150),
    html,
    text,
    ...(replyTo ? { replyTo } : {}),
    // Lets Gmail, Apple Mail and Outlook show their own Unsubscribe button,
    // which people press instead of "Report spam".
    headers: {
      'List-Unsubscribe': `<${unsubscribe}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  };
}

export function reminderSubject(names: string[]) {
  if (names.length === 1) return `🎂 ${names[0]} has a birthday today`;
  if (names.length === 2) return `🎂 ${names[0]} and ${names[1]} have birthdays today`;
  return `🎂 ${names[0]} and ${names.length - 1} others have birthdays today`;
}

export function earlyReminderSubject(names: string[], days: number) {
  if (names.length === 1) return `🎉 Coming Soon! ${names[0]}’s birthday is in ${days} days`;
  const who =
    names.length === 2 ? `${names[0]} and ${names[1]}` : `${names[0]} and ${names.length - 1} others`;
  return `🎉 Coming Soon! ${who} have birthdays in ${days} days`;
}
