import { Section } from '@react-email/components';
import type { CSSProperties } from 'react';
import {
  APP_URL,
  EmailLayout,
  Feature,
  HeroImage,
  Lead,
  Paragraph,
  PrimaryButton,
  SignOff,
  Title,
  colors,
} from '../lib/email/EmailLayout';

/**
 * The BirthDiary v2 announcement. Not sent by any route or cron job: only
 * scripts/send-announcement.ts can send it, by hand, and it refuses until
 * v2 is live (the picture and unsubscribe link below are served by v2).
 */

export const ANNOUNCEMENT_SUBJECT = '🎂 Meet the New BirthDiary — A Fresh Look, Better Reminders!';
export const ANNOUNCEMENT_GIF = `${APP_URL}/email/birthdiary-v2.gif`;
export const ANNOUNCEMENT_STILL = `${APP_URL}/email/birthdiary-v2.png`;

interface Props {
  name?: string;
  unsubscribeUrl?: string;
  /** Mention the 3-day reminder. Only once people can really turn it on. */
  earlyReminders?: boolean;
}

export default function ProductUpdateEmail({
  name = 'there',
  unsubscribeUrl,
  earlyReminders = false,
}: Props) {
  return (
    <EmailLayout
      unsubscribeUrl={unsubscribeUrl}
      preview="A fresh look, Dark Mode, and birthdays saved on exactly the right day."
      footerNote="You’re getting this one-time update because you have a BirthDiary account."
      hero={
        <HeroImage
          src={ANNOUNCEMENT_GIF}
          still={ANNOUNCEMENT_STILL}
          alt="Meet the new BirthDiary, now in light and dark"
        />
      }
    >
      <Title>Meet the new BirthDiary 🎂</Title>

      <Lead>
        {`Hi ${name}, we’ve given your birthday diary a fresh look and made its reminders better. Here’s what’s new.`}
      </Lead>

      <Section style={list}>
        <Feature icon="🎨" title="A fresh look">
          Cleaner and calmer, with the next birthday always up front.
        </Feature>

        <Feature icon="🌙" title="Dark Mode">
          Follows your device, or choose light or dark yourself.
        </Feature>

        <Feature icon="📅" title="Upcoming Birthdays">
          A new filter shows everyone celebrating in the next 30 days.
        </Feature>

        <Feature icon="✅" title="More accurate dates">
          On some phones, editing a birthday could save it a day early. That’s fixed. Please
          take a moment to check your saved dates.
        </Feature>

        <Feature icon="💌" title="Nicer reminder emails">
          Redesigned, and easy to read in light or dark.
        </Feature>

        {earlyReminders && (
          <Feature icon="⏰" title="Early reminders">
            Want time to find a gift? Turn on a reminder 3 days ahead in your profile.
          </Feature>
        )}
      </Section>

      <PrimaryButton href={APP_URL}>Explore the New BirthDiary</PrimaryButton>

      <Paragraph>
        Thank you for being one of our first users. Every birthday you remember makes
        someone’s day.
      </Paragraph>

      <SignOff>
        With love,
        <br />
        The BirthDiary Team 🎈
      </SignOff>
    </EmailLayout>
  );
}

const list: CSSProperties = {
  margin: '28px 0 0',
  color: colors.text,
};
