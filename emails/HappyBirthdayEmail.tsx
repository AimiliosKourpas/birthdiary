import { Link, Text } from '@react-email/components';
import type { CSSProperties } from 'react';
import {
  EmailLayout,
  Eyebrow,
  Paragraph,
  PROFILE_URL,
  SignOff,
  Title,
  footerLink,
} from '../lib/email/EmailLayout';

interface HappyBirthdayEmailProps {
  name?: string;
  unsubscribeUrl?: string;
}

export default function HappyBirthdayEmail({
  name = 'friend',
  unsubscribeUrl,
}: HappyBirthdayEmailProps) {
  return (
    <EmailLayout
      unsubscribeUrl={unsubscribeUrl}
      preview="🎂 Happy Birthday from BirthDiary!"
      footerNote={
        <>
          You’re getting this because today is the birthday saved in your BirthDiary
          profile.{' '}
          <Link href={PROFILE_URL} style={footerLink} className="bd-muted">
            Manage notifications
          </Link>
        </>
      }
    >
      <Text style={cake}>🎂</Text>

      <Eyebrow>Today is your day</Eyebrow>

      <Title>Happy Birthday, {name}! 🎉</Title>

      <Paragraph>
        Wishing you a beautiful day full of love, smiles, and tiny happy moments.
      </Paragraph>

      <Paragraph>
        Thank you for being part of BirthDiary. Today is your day — enjoy every second of
        it. 💖
      </Paragraph>

      <SignOff>
        With love,
        <br />
        BirthDiary 🎈
      </SignOff>
    </EmailLayout>
  );
}

const cake: CSSProperties = {
  margin: '0 0 12px',
  fontSize: '56px',
  lineHeight: '64px',
  textAlign: 'center',
};
