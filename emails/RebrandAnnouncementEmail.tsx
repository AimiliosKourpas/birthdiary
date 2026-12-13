import { Section, Text } from '@react-email/components';
import type { CSSProperties } from 'react';
import {
  APP_URL,
  EmailLayout,
  Feature,
  HeroBand,
  Paragraph,
  SignOff,
  colors,
} from '../lib/email/EmailLayout';

// The rebrand announcement that went out to existing users. Nothing in
// the app sends it any more; it is kept as a record and as a preview.

interface Props {
  name?: string;
}

const appUrl = `${APP_URL}/about`;

export default function RebrandAnnouncementEmail({ name = 'there' }: Props) {
  return (
    <EmailLayout
      preview="🎉 BirthDiary got a fresh new look!"
      footerNote="You’re getting this because you have a BirthDiary account."
      hero={
        <HeroBand
          title="BirthDiary got a fresh new look! 🎉"
          subtitle={<>Hi {name}, we made BirthDiary brighter, warmer, and easier to use.</>}
          buttonLabel="Open BirthDiary"
          buttonHref={appUrl}
        />
      }
    >
      <Paragraph>
        BirthDiary started with one simple idea: help you remember the people you care about.
      </Paragraph>

      <Text style={sectionTitle} className="bd-accent">
        What’s new?
      </Text>

      <Section>
        <Feature icon="✨" title="Fresh new design">
          A more colorful and joyful look for your birthday diary.
        </Feature>

        <Feature icon="📱" title="Better mobile experience">
          Smoother, cleaner, and easier to use from your phone.
        </Feature>

        <Feature icon="🎂" title="Improved birthday reminders">
          Keep track of special days and never miss a birthday again.
        </Feature>

        <Feature icon="💌" title="Birthday emails are coming">
          Soon, BirthDiary can send a sweet birthday message on your special day.
        </Feature>
      </Section>

      <Paragraph>
        Thank you for being part of BirthDiary. This little project means a lot to us.
      </Paragraph>

      <SignOff>
        With love,
        <br />
        The BirthDiary Team 🎈
      </SignOff>
    </EmailLayout>
  );
}

const sectionTitle: CSSProperties = {
  margin: '28px 0 12px',
  color: colors.purple,
  fontSize: '13px',
  lineHeight: '20px',
  fontWeight: 700,
  letterSpacing: '0.6px',
  textTransform: 'uppercase',
  textAlign: 'center',
};
