import { afterEach, describe, expect, it } from 'vitest';
import {
  ageOn,
  compareDateOnly,
  daysUntilNextBirthday,
  formatDateOnly,
  formatFullDate,
  formatMonthDay,
  fromLocalDate,
  isBirthdayOn,
  isLeapYear,
  localToday,
  monthDayKey,
  normalizeBirthday,
  observedBirthday,
  parseDateOnly,
  toLocalDate,
  utcToday,
} from '@/lib/birthdays';

const d = (year: number, month: number, day: number) => ({ year, month, day });

describe('parseDateOnly', () => {
  it('parses a YYYY-MM-DD string', () => {
    expect(parseDateOnly('1990-05-10')).toEqual(d(1990, 5, 10));
  });

  it('uses only the date part of a timestamp', () => {
    expect(parseDateOnly('1990-05-10T00:00:00+00:00')).toEqual(d(1990, 5, 10));
    expect(parseDateOnly('1990-05-10 23:59:59')).toEqual(d(1990, 5, 10));
  });

  it('rejects missing, malformed and impossible dates', () => {
    expect(parseDateOnly(null)).toBeNull();
    expect(parseDateOnly(undefined)).toBeNull();
    expect(parseDateOnly('')).toBeNull();
    expect(parseDateOnly('10/05/1990')).toBeNull();
    expect(parseDateOnly('1990-13-01')).toBeNull();
    expect(parseDateOnly('1990-04-31')).toBeNull();
    expect(parseDateOnly('1990-05-100')).toBeNull();
  });

  it('accepts February 29 only in leap years', () => {
    expect(parseDateOnly('2000-02-29')).toEqual(d(2000, 2, 29));
    expect(parseDateOnly('2001-02-29')).toBeNull();
  });

  it('round-trips through formatDateOnly', () => {
    expect(formatDateOnly(parseDateOnly('2004-02-29')!)).toBe('2004-02-29');
    expect(formatDateOnly(d(987, 1, 5))).toBe('0987-01-05');
  });
});

describe('isLeapYear', () => {
  it('follows the Gregorian rules', () => {
    expect(isLeapYear(2024)).toBe(true);
    expect(isLeapYear(2025)).toBe(false);
    expect(isLeapYear(1900)).toBe(false);
    expect(isLeapYear(2000)).toBe(true);
  });
});

describe('isBirthdayOn', () => {
  it('matches month and day regardless of year', () => {
    expect(isBirthdayOn(d(1990, 5, 10), d(2026, 5, 10))).toBe(true);
    expect(isBirthdayOn(d(1990, 5, 10), d(2026, 5, 9))).toBe(false);
    expect(isBirthdayOn(d(1990, 5, 10), d(2026, 6, 10))).toBe(false);
  });
});

describe('February 29 birthdays', () => {
  const leapling = d(2000, 2, 29);

  it('are observed on February 28 in a non-leap year', () => {
    expect(observedBirthday(leapling, 2026)).toEqual({ month: 2, day: 28 });
    expect(isBirthdayOn(leapling, d(2026, 2, 28))).toBe(true);
    expect(isBirthdayOn(leapling, d(2026, 3, 1))).toBe(false);
  });

  it('are observed on February 29 in a leap year, not February 28', () => {
    expect(observedBirthday(leapling, 2028)).toEqual({ month: 2, day: 29 });
    expect(isBirthdayOn(leapling, d(2028, 2, 29))).toBe(true);
    expect(isBirthdayOn(leapling, d(2028, 2, 28))).toBe(false);
  });

  it('do not turn February 28 birthdays into leap-day birthdays', () => {
    const feb28 = d(1995, 2, 28);
    expect(isBirthdayOn(feb28, d(2028, 2, 28))).toBe(true);
    expect(isBirthdayOn(feb28, d(2028, 2, 29))).toBe(false);
  });

  it('count days to the observed date', () => {
    expect(daysUntilNextBirthday(leapling, d(2026, 2, 27))).toBe(1);
    expect(daysUntilNextBirthday(leapling, d(2026, 2, 28))).toBe(0);
    // Day after the observed date in 2026 -> next is Feb 28, 2027.
    expect(daysUntilNextBirthday(leapling, d(2026, 3, 1))).toBe(364);
    // From March 2027 the next one is the real Feb 29, 2028.
    expect(daysUntilNextBirthday(leapling, d(2027, 3, 1))).toBe(365);
    expect(daysUntilNextBirthday(leapling, d(2028, 2, 28))).toBe(1);
  });

  it('change age on the observed date', () => {
    expect(ageOn(leapling, d(2026, 2, 27))).toBe(25);
    expect(ageOn(leapling, d(2026, 2, 28))).toBe(26);
    expect(ageOn(leapling, d(2028, 2, 28))).toBe(27);
    expect(ageOn(leapling, d(2028, 2, 29))).toBe(28);
  });
});

describe('daysUntilNextBirthday', () => {
  it('is 0 on the birthday and 1 the day before', () => {
    expect(daysUntilNextBirthday(d(1990, 5, 10), d(2026, 5, 10))).toBe(0);
    expect(daysUntilNextBirthday(d(1990, 5, 10), d(2026, 5, 9))).toBe(1);
  });

  it('rolls over to next year once the birthday has passed', () => {
    expect(daysUntilNextBirthday(d(1990, 5, 10), d(2026, 5, 11))).toBe(364);
    // 2027-05-11 -> 2028-05-10 crosses Feb 29, 2028.
    expect(daysUntilNextBirthday(d(1990, 5, 10), d(2027, 5, 11))).toBe(365);
  });

  it('crosses the year boundary', () => {
    expect(daysUntilNextBirthday(d(1990, 1, 1), d(2026, 12, 31))).toBe(1);
    expect(daysUntilNextBirthday(d(1990, 12, 31), d(2026, 1, 1))).toBe(364);
  });

  it('is not thrown off by daylight-saving changes between the two dates', () => {
    // Europe and the US both change clocks between these dates.
    expect(daysUntilNextBirthday(d(1990, 4, 15), d(2026, 3, 15))).toBe(31);
    expect(daysUntilNextBirthday(d(1990, 11, 15), d(2026, 10, 15))).toBe(31);
  });
});

describe('ageOn', () => {
  it('counts completed years', () => {
    const birthday = d(1990, 5, 10);
    expect(ageOn(birthday, d(2026, 5, 9))).toBe(35);
    expect(ageOn(birthday, d(2026, 5, 10))).toBe(36);
    expect(ageOn(birthday, d(2026, 12, 31))).toBe(36);
    expect(ageOn(birthday, d(2027, 1, 1))).toBe(36);
  });
});

describe('sorting and formatting helpers', () => {
  it('monthDayKey orders by month then day, ignoring the year', () => {
    expect(monthDayKey(d(2001, 3, 9))).toBeLessThan(monthDayKey(d(1980, 3, 10)));
    expect(monthDayKey(d(2001, 12, 1))).toBeGreaterThan(monthDayKey(d(1980, 11, 30)));
  });

  it('compareDateOnly orders full dates', () => {
    expect(compareDateOnly(d(1980, 6, 1), d(1990, 1, 1))).toBeLessThan(0);
    expect(compareDateOnly(d(1990, 1, 2), d(1990, 1, 1))).toBeGreaterThan(0);
    expect(compareDateOnly(d(1990, 1, 1), d(1990, 1, 1))).toBe(0);
  });

  it('formatMonthDay shows the stored day', () => {
    expect(formatMonthDay(d(1990, 5, 10))).toBe('May 10');
    expect(formatMonthDay(d(2000, 2, 29))).toBe('February 29');
    expect(formatMonthDay(d(1990, 1, 1))).toBe('January 1');
  });
});

// Node re-reads process.env.TZ, so each case below really runs the code
// as if the device were in that timezone.
describe('timezone independence', () => {
  const originalTz = process.env.TZ;

  afterEach(() => {
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
  });

  const zones = [
    'Pacific/Honolulu', // UTC-10
    'America/Los_Angeles', // UTC-8/-7
    'America/New_York', // UTC-5/-4
    'UTC',
    'Europe/Athens', // UTC+2/+3
    'Asia/Kolkata', // UTC+5:30
    'Pacific/Auckland', // UTC+12/+13
    'Pacific/Kiritimati', // UTC+14
  ];

  it.each(zones)('stored birthdays read back as the same day in %s', (zone) => {
    process.env.TZ = zone;

    for (const value of ['1990-05-10', '2000-01-01', '1999-12-31', '2004-02-29']) {
      const parsed = parseDateOnly(value)!;

      expect(formatDateOnly(parsed)).toBe(value);
      // The date picker round trip: stored string -> local Date -> stored string.
      expect(formatDateOnly(fromLocalDate(toLocalDate(parsed)))).toBe(value);
    }

    expect(formatMonthDay(d(1990, 5, 10))).toBe('May 10');
    expect(formatMonthDay(d(2000, 1, 1))).toBe('January 1');
  });

  it.each(zones)('a birthday is "today" on the right local day in %s', (zone) => {
    process.env.TZ = zone;

    // Local noon on May 10, whatever the zone.
    const today = localToday(new Date(2026, 4, 10, 12, 0, 0));

    expect(today).toEqual(d(2026, 5, 10));
    expect(isBirthdayOn(parseDateOnly('1990-05-10')!, today)).toBe(true);
    expect(isBirthdayOn(parseDateOnly('1990-05-09')!, today)).toBe(false);
    expect(isBirthdayOn(parseDateOnly('1990-05-11')!, today)).toBe(false);
    expect(daysUntilNextBirthday(parseDateOnly('1990-05-11')!, today)).toBe(1);
    expect(ageOn(parseDateOnly('1990-05-10')!, today)).toBe(36);
  });

  it('localToday follows the device clock around midnight', () => {
    // One instant: 2026-05-10 22:30 UTC.
    const instant = new Date(Date.UTC(2026, 4, 10, 22, 30));

    process.env.TZ = 'America/Los_Angeles';
    expect(localToday(instant)).toEqual(d(2026, 5, 10));

    process.env.TZ = 'Europe/Athens';
    expect(localToday(instant)).toEqual(d(2026, 5, 11));
  });

  it('utcToday ignores the device timezone', () => {
    const instant = new Date(Date.UTC(2026, 4, 10, 1, 0)); // the reminder cron's 01:00 UTC

    for (const zone of zones) {
      process.env.TZ = zone;
      expect(utcToday(instant)).toEqual(d(2026, 5, 10));
    }
  });
});

describe('10/05/2000 (10 May) stays 10 May', () => {
  const originalTz = process.env.TZ;
  afterEach(() => {
    if (originalTz === undefined) delete process.env.TZ;
    else process.env.TZ = originalTz;
  });

  // Includes places whose clocks skip midnight (Beirut, Cairo, Santiago, Havana).
  const zones = [
    'Pacific/Honolulu', 'America/Los_Angeles', 'America/Santiago', 'America/Havana', 'America/Sao_Paulo',
    'UTC', 'Europe/London', 'Europe/Athens', 'Asia/Beirut', 'Africa/Cairo', 'Asia/Kolkata', 'Pacific/Kiritimati',
  ];

  it.each(zones)('every day of three years survives the date picker in %s', (zone) => {
    process.env.TZ = zone;
    for (const year of [2000, 2025, 2026]) {
      for (let n = 0; n < 366; n++) {
        const day = new Date(Date.UTC(year, 0, 1 + n));
        const value = day.toISOString().slice(0, 10);
        expect(formatDateOnly(fromLocalDate(toLocalDate(parseDateOnly(value)!)))).toBe(value);
      }
    }
  });

  it('the old code lost a day east of UTC (the bug this replaces)', () => {
    process.env.TZ = 'Europe/Athens';
    const picked = new Date(2000, 4, 10);
    expect(picked.toISOString().split('T')[0]).toBe('2000-05-09');
    expect(formatDateOnly(fromLocalDate(picked))).toBe('2000-05-10');
  });

  it('is shown in full with the month spelled out', () => {
    expect(formatFullDate(d(2000, 5, 10))).toBe('10 May 2000');
    expect(formatFullDate(d(2000, 10, 5))).toBe('5 Oct 2000');
    expect(formatFullDate(d(2004, 2, 29))).toBe('29 Feb 2004');
  });

  it('half-typed years do not turn into the 1900s', () => {
    expect(toLocalDate(d(20, 5, 10)).getFullYear()).toBe(20);
  });
});

describe('normalizeBirthday', () => {
  const now = new Date('2026-05-10T12:00:00Z');

  it('keeps real dates unchanged', () => {
    for (const v of ['2000-05-10', '2000-10-05', '2004-02-29', '1900-01-01']) expect(normalizeBirthday(v, now)).toBe(v);
  });

  it('refuses everything ambiguous or impossible', () => {
    for (const v of ['10/05/2000', '2001-02-29', '1899-12-31', '2026-05-12', '', null, undefined, 5, '2000-05-10T00:00:00Z'])
      expect(normalizeBirthday(v, now)).toBeNull();
  });

  it('accepts "today" for someone already in tomorrow’s timezone', () => {
    expect(normalizeBirthday('2026-05-11', now)).toBe('2026-05-11');
    expect(normalizeBirthday('2026-05-11', new Date('2026-05-10T09:00:00Z'))).toBeNull();
  });
});
