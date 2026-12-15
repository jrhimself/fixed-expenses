import { describe, it, expect, afterEach } from 'vitest';
import { periodesVanJaar, periodeVanMaand, dagErvoor, dagErna, dagenInMaand, eindigtEenDagTeVroeg } from '../lib/periodes.js';

const TZ = process.env.TZ;
afterEach(() => {
  if (TZ === undefined) delete process.env.TZ;
  else process.env.TZ = TZ;
});

describe('periodesVanJaar', () => {
  it('makes twelve periods from the salary day to the day before the next one', () => {
    const ps = periodesVanJaar(2027, 25);
    expect(ps).toHaveLength(12);
    expect(ps[0]).toEqual({ start_datum: '2027-01-25', eind_datum: '2027-02-24' });
    expect(ps[1]).toEqual({ start_datum: '2027-02-25', eind_datum: '2027-03-24' });
    expect(ps[11]).toEqual({ start_datum: '2027-12-25', eind_datum: '2028-01-24' });
  });

  it('leaves no day out and lets no two periods overlap', () => {
    for (const dag of [1, 15, 25, 28, 29, 30, 31]) {
      const ps = periodesVanJaar(2028, dag);
      for (let i = 1; i < ps.length; i++) expect(ps[i].start_datum).toBe(dagErna(ps[i - 1].eind_datum));
      expect(periodesVanJaar(2029, dag)[0].start_datum).toBe(dagErna(ps[11].eind_datum));
    }
  });

  it('starts on the last day of a month that is shorter than the salary day', () => {
    expect(periodeVanMaand(2027, 1, 31)).toEqual({ start_datum: '2027-02-28', eind_datum: '2027-03-30' });
    expect(periodeVanMaand(2028, 1, 30)).toEqual({ start_datum: '2028-02-29', eind_datum: '2028-03-29' });
    expect(periodeVanMaand(2027, 0, 31)).toEqual({ start_datum: '2027-01-31', eind_datum: '2027-02-27' });
  });

  // Before 2.0.0 every period made on a server east of Greenwich ended a day early (the 2027 periods in production
  // end on the 23rd). The dates must not depend on the time zone of the server.
  for (const zone of ['UTC', 'Europe/Amsterdam', 'Pacific/Auckland', 'America/Los_Angeles']) {
    it(`gives the same dates in ${zone}`, () => {
      process.env.TZ = zone;
      const ps = periodesVanJaar(2027, 25);
      expect(ps.map((p) => p.eind_datum)).toEqual([
        '2027-02-24', '2027-03-24', '2027-04-24', '2027-05-24', '2027-06-24', '2027-07-24',
        '2027-08-24', '2027-09-24', '2027-10-24', '2027-11-24', '2027-12-24', '2028-01-24',
      ]);
    });
  }
});

describe('dates', () => {
  it('steps a day across months, years and leap days', () => {
    expect(dagErvoor('2027-03-01')).toBe('2027-02-28');
    expect(dagErvoor('2028-03-01')).toBe('2028-02-29');
    expect(dagErna('2027-12-31')).toBe('2028-01-01');
    expect(dagErvoor('2027-01-01')).toBe('2026-12-31');
  });
  it('steps across a change to summer time', () => {
    process.env.TZ = 'Europe/Amsterdam';
    expect(dagErna('2027-03-28')).toBe('2027-03-29');
    expect(dagErvoor('2027-10-31')).toBe('2027-10-30');
  });
  it('counts the days of a month', () => {
    expect(dagenInMaand(2027, 1)).toBe(28);
    expect(dagenInMaand(2028, 1)).toBe(29);
    expect(dagenInMaand(2027, 11)).toBe(31);
  });
});

describe('eindigtEenDagTeVroeg', () => {
  const verwacht = { start_datum: '2027-03-25', eind_datum: '2027-04-24' };
  it('spots a period that ends the day before it should', () => {
    expect(eindigtEenDagTeVroeg({ start_datum: '2027-03-25', eind_datum: '2027-04-23' }, verwacht)).toBe(true);
  });
  it('leaves a period alone that is right or was given another end', () => {
    expect(eindigtEenDagTeVroeg({ start_datum: '2027-03-25', eind_datum: '2027-04-24' }, verwacht)).toBe(false);
    expect(eindigtEenDagTeVroeg({ start_datum: '2027-03-25', eind_datum: '2027-04-20' }, verwacht)).toBe(false);
    expect(eindigtEenDagTeVroeg({ start_datum: '2027-03-24', eind_datum: '2027-04-23' }, verwacht)).toBe(false);
  });
});
