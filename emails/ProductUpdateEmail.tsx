import { Section } from '@react-email/components';
import type { CSSProperties } from 'react';
import {
  APP_URL,
  EmailLayout,
  Eyebrow,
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
      preview="Same birthday magic. A whole new experience."
      footerNote="You’re getting this one-time update because you have a BirthDiary account."
      hero={
        <HeroImage
          src={ANNOUNCEMENT_GIF}
          still={ANNOUNCEMENT_STILL}
          alt="Meet the new BirthDiary, now in light and dark"
        />
      }
    >
      <Paragraph>{`Hey ${name}! 💜`}</Paragraph>

      <Title>BirthDiary just got a makeover! ✨</Title>

      <Lead>Same birthday magic. A whole new experience.</Lead>

      <Paragraph>
        We’ve made remembering your favorite people’s birthdays even easier.
      </Paragraph>

      <Eyebrow>What’s new?</Eyebrow>

      <Section style={list}>
        <Feature icon="🌙" title="Dark Mode">
          A beautiful new experience, day or night.
        </Feature>

        <Feature icon="✨" title="Fresh Design">
          A cleaner, smoother interface.
        </Feature>

        <Feature icon="📅" title="Smarter Birthday Tracking">
          More accurate dates and a new Upcoming Birthdays filter.
        </Feature>

        <Feature icon="🎉" title="Better Reminders">
          {earlyReminders
            ? 'Redesigned emails and an optional reminder 3 days before a birthday.'
            : 'Redesigned emails, easy to read day or night.'}
        </Feature>
      </Section>

      <Paragraph>
        <strong>One small favor:</strong> please take a moment to check your saved birthdays.
        On some phones, a date could be saved a day early. That’s fixed now.
      </Paragraph>

      <Section style={everyone}>
        <Feature icon="❤️" title="BirthDiary is for everyone">
          Friends, families, partners, and anyone who wants to remember the birthdays of
          the people they care about. Whether it’s your best friend, your family, your
          partner, or someone special, every birthday deserves to be remembered. And
          everyone is welcome to be part of BirthDiary.
        </Feature>
      </Section>

      <Paragraph>
        Thank you for being part of our growing community. We’re just getting started!
      </Paragraph>

      <PrimaryButton href={APP_URL}>Explore the New BirthDiary</PrimaryButton>

      <Paragraph>Never miss a birthday. ❤️</Paragraph>

      <SignOff>The BirthDiary Team</SignOff>
    </EmailLayout>
  );
}

const list: CSSProperties = {
  margin: '12px 0 0',
  color: colors.text,
};

const everyone: CSSProperties = {
  margin: '16px 0 0',
};
