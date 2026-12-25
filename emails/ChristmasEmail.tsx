import type { CSSProperties } from 'react';
import { Heading, Section, Text } from '@react-email/components';
import {
  APP_URL,
  EmailLayout,
  Paragraph,
  PrimaryButton,
  SignOff,
} from '../lib/email/EmailLayout';

/**
 * The yearly Christmas greeting. Sent on 25 December by
 * /api/cron/christmas, at most once a year per person (see lib/email/seasonal.ts).
 * No pictures, so it looks the same whether images load or not.
 */

export const CHRISTMAS_SUBJECT = '🎄 Merry Christmas from BirthDiary!';

export default function ChristmasEmail({
  name = 'there',
  unsubscribeUrl,
}: {
  name?: string;
  unsubscribeUrl?: string;
}) {
  return (
    <EmailLayout
      unsubscribeUrl={unsubscribeUrl}
      preview="Wishing you a warm and joyful holiday season. 🎄"
      footerNote="You’re getting this holiday greeting because you have a BirthDiary account."
      hero={
        <Section style={band} className="bd-hero">
          <Text style={ornaments}>🎄 ✨ 🎁</Text>
          <Heading as="h1" style={bandTitle} className="bd-title">
            Merry Christmas!
          </Heading>
          <Text style={bandSubtitle}>& a happy new year</Text>
        </Section>
      }
    >
      <Paragraph>{`Hey ${name}! 💜`}</Paragraph>

      <Paragraph>
        From all of us at BirthDiary, we wish you a warm and joyful Christmas, surrounded
        by the people you love.
      </Paragraph>

      <Paragraph>
        Thank you for celebrating so many birthdays with us this year. Here’s to another
        year of never missing the moments that matter. 🥂
      </Paragraph>

      <PrimaryButton href={APP_URL}>Open BirthDiary</PrimaryButton>

      <SignOff>Happy holidays, The BirthDiary Team</SignOff>
    </EmailLayout>
  );
}

// A deep green-to-purple band reads as festive in light and dark mode alike,
// so it needs no dark-mode override. The solid colour is the fallback for
// inboxes that ignore gradients.
const band: CSSProperties = {
  backgroundColor: '#14532d',
  backgroundImage: 'linear-gradient(135deg, #14532d 0%, #3b1d6e 100%)',
  padding: '44px 32px 40px',
  textAlign: 'center',
};

const ornaments: CSSProperties = {
  margin: '0 0 12px',
  fontSize: '28px',
  lineHeight: '34px',
  letterSpacing: '6px',
};

const bandTitle: CSSProperties = {
  margin: 0,
  color: '#ffffff',
  fontSize: '32px',
  lineHeight: '40px',
  fontWeight: 800,
  letterSpacing: '-0.5px',
};

const bandSubtitle: CSSProperties = {
  margin: '8px 0 0',
  color: '#e9ddff',
  fontSize: '16px',
  lineHeight: '24px',
};
