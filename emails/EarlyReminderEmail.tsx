import { Column, Link, Row, Section, Text } from '@react-email/components';
import type { CSSProperties } from 'react';
import { nextBirthdayDate, parseDateOnly, utcToday, type DateOnly } from '../lib/birthdays';
import { EARLY_REMINDER_DAYS } from '../lib/email/birthday-emails';
import {
  APP_URL,
  EmailLayout,
  Eyebrow,
  Lead,
  PrimaryButton,
  PROFILE_URL,
  SignOff,
  Title,
  colors,
  footerLink,
  softPanel,
} from '../lib/email/EmailLayout';

// Sent by /api/cron three days before a friend's birthday, to people who
// turned early reminders on. One email per person, however many friends.

export interface EarlyReminderEmailProps {
  name?: string;
  friends: { name: string; birthday: string }[];
  /** The calendar date the email is sent on. */
  today?: DateOnly;
  unsubscribeUrl?: string;
}

function upcoming(birthday: string, today: DateOnly) {
  const born = parseDateOnly(birthday);
  if (!born) return null;

  const next = nextBirthdayDate(born, today);
  const date = new Date(Date.UTC(next.year, next.month - 1, next.day)).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return { age: next.year - born.year, date };
}

export default function EarlyReminderEmail({
  name = 'there',
  friends,
  today = utcToday(),
  unsubscribeUrl,
}: EarlyReminderEmailProps) {
  const days = EARLY_REMINDER_DAYS;
  const only = friends.length === 1 ? friends[0].name : null;

  return (
    <EmailLayout
      unsubscribeUrl={unsubscribeUrl}
      preview={
        only
          ? `${only}’s birthday is in ${days} days. Time to plan something nice.`
          : `${friends.length} birthdays are in ${days} days. Time to plan something nice.`
      }
      footerNote={
        <>
          You’re getting this because early reminders are turned on in your BirthDiary
          profile.{' '}
          <Link href={PROFILE_URL} style={footerLink} className="bd-muted">
            Manage notifications
          </Link>
        </>
      }
    >
      <Eyebrow>Coming soon</Eyebrow>

      <Title>
        {only ? `${only}’s birthday is in ${days}\u00a0days\u00a0🎉` : `${friends.length} birthdays in ${days}\u00a0days\u00a0🎉`}
      </Title>

      <Lead>
        {`Hi ${name}, ${
          only ? `${only}’s birthday is` : 'these birthdays are'
        } coming up in just ${days} days. Don’t forget to make ${only ? 'it' : 'them'} special!`}
      </Lead>

      <Section style={list}>
        {friends.map((friend, index) => {
          const next = upcoming(friend.birthday, today);

          return (
            <Section key={index} style={softPanel} className="bd-soft">
              <Row>
                <Column style={iconCell}>
                  <Text style={icon}>🎁</Text>
                </Column>
                <Column style={bodyCell}>
                  <Text style={friendName} className="bd-heading">
                    {friend.name}
                  </Text>
                  {next && (
                    <Text style={friendInfo} className="bd-text">
                      turns <strong>{next.age}</strong> on {next.date}
                    </Text>
                  )}
                </Column>
              </Row>
            </Section>
          );
        })}
      </Section>

      <PrimaryButton href={APP_URL}>Open BirthDiary</PrimaryButton>

      <SignOff>
        A little planning goes a long way.
        <br />— BirthDiary
      </SignOff>
    </EmailLayout>
  );
}

const list: CSSProperties = { margin: '28px 0 0' };
const iconCell: CSSProperties = { width: '44px', verticalAlign: 'middle' };
const bodyCell: CSSProperties = { verticalAlign: 'middle' };
const icon: CSSProperties = { margin: 0, fontSize: '26px', lineHeight: '32px' };

const friendName: CSSProperties = {
  margin: 0,
  color: colors.heading,
  fontSize: '18px',
  lineHeight: '26px',
  fontWeight: 700,
};

const friendInfo: CSSProperties = {
  margin: '2px 0 0',
  color: colors.text,
  fontSize: '15px',
  lineHeight: '22px',
};
