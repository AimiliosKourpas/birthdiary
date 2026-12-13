import { Column, Link, Row, Section, Text } from '@react-email/components';
import type { CSSProperties } from 'react';
import { ageOn, parseDateOnly, utcToday, type DateOnly } from '../lib/birthdays';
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

// Despite the file name, this is the daily birthday REMINDER email sent
// by /api/cron ("these friends have a birthday today").

export interface WelcomeEmailProps {
  name?: string;
  items?: string[];
  friends?: { name: string; birthday: string }[];
  /** The calendar date the reminder is for. */
  today?: DateOnly;
  unsubscribeUrl?: string;
}

// The reminder cron picks "today" as the UTC calendar date, so the age
// shown here is worked out against the same date.
function getAge(birthday: string, today: DateOnly) {
  const birthDate = parseDateOnly(birthday);
  return birthDate ? ageOn(birthDate, today) : null;
}

export default function WelcomeEmail({
  name = 'there',
  items = [],
  friends = [],
  today = utcToday(),
  unsubscribeUrl,
}: WelcomeEmailProps) {
  const todayFormatted = new Date(
    Date.UTC(today.year, today.month - 1, today.day)
  ).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <EmailLayout
      unsubscribeUrl={unsubscribeUrl}
      preview="🎂 Birthday reminders from BirthDiary"
      footerNote={
        <>
          You’re getting this because birthday notifications are turned on in your
          BirthDiary profile.{' '}
          <Link href={PROFILE_URL} style={footerLink} className="bd-muted">
            Manage notifications
          </Link>
        </>
      }
    >
      <Eyebrow>Birthday reminder</Eyebrow>

      <Title>Hi {name}, don’t forget today’s birthdays 🎉</Title>

      <Lead>Today is {todayFormatted}. Here’s who deserves a little birthday love.</Lead>

      <Section style={list}>
        {friends.length > 0 ? (
          friends.map((friend, index) => {
            const age = getAge(friend.birthday, today);

            return (
              <Section key={index} style={softPanel} className="bd-soft">
                <Row>
                  <Column style={iconCell}>
                    <Text style={icon}>🎈</Text>
                  </Column>
                  <Column style={bodyCell}>
                    <Text style={friendName} className="bd-heading">
                      {friend.name}
                    </Text>
                    <Text style={friendInfo} className="bd-text">
                      {age === null ? (
                        <>has a birthday today</>
                      ) : (
                        <>
                          is turning <strong>{age}</strong> today
                        </>
                      )}
                    </Text>
                  </Column>
                </Row>
              </Section>
            );
          })
        ) : (
          <Section style={softPanel} className="bd-soft">
            <Text style={emptyTitle} className="bd-heading">
              No birthdays today 🌸
            </Text>
            <Text style={emptyText} className="bd-text">
              Enjoy your day — BirthDiary will let you know when someone special is coming up.
            </Text>
          </Section>
        )}
      </Section>

      {friends.length > 0 && (
        <Text style={nudge} className="bd-text">
          Send a message, make a call, or share a little love 💖
        </Text>
      )}

      {items.length > 0 && (
        <Section style={upcoming}>
          <Text style={sectionTitle} className="bd-accent">
            Upcoming reminders
          </Text>

          {items.map((item, index) => (
            <Text key={index} style={upcomingItem} className="bd-text">
              ✨ {item}
            </Text>
          ))}
        </Section>
      )}

      <PrimaryButton href={APP_URL}>Open BirthDiary</PrimaryButton>

      <SignOff>
        Keep celebrating the people you love.
        <br />— BirthDiary
      </SignOff>
    </EmailLayout>
  );
}

const list: CSSProperties = {
  margin: '28px 0 0',
};

const iconCell: CSSProperties = {
  width: '44px',
  verticalAlign: 'middle',
};

const bodyCell: CSSProperties = {
  verticalAlign: 'middle',
};

const icon: CSSProperties = {
  margin: 0,
  fontSize: '26px',
  lineHeight: '32px',
};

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

const emptyTitle: CSSProperties = {
  margin: 0,
  color: colors.heading,
  fontSize: '17px',
  lineHeight: '26px',
  fontWeight: 700,
  textAlign: 'center',
};

const emptyText: CSSProperties = {
  margin: '4px 0 0',
  color: colors.text,
  fontSize: '15px',
  lineHeight: '23px',
  textAlign: 'center',
};

const nudge: CSSProperties = {
  margin: '12px 0 0',
  color: colors.text,
  fontSize: '15px',
  lineHeight: '24px',
  textAlign: 'center',
};

const upcoming: CSSProperties = {
  margin: '24px 0 0',
};

const sectionTitle: CSSProperties = {
  margin: '0 0 8px',
  color: colors.purple,
  fontSize: '13px',
  lineHeight: '20px',
  fontWeight: 700,
  letterSpacing: '0.6px',
  textTransform: 'uppercase',
};

const upcomingItem: CSSProperties = {
  margin: '6px 0',
  color: colors.text,
  fontSize: '15px',
  lineHeight: '22px',
};
