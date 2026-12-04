import { daysToMs, hoursToMs, kilobytesToBytes, minutesToMs, secondsToMs } from './units';

describe('units', () => {
  it('converts durations to milliseconds', () => {
    expect(secondsToMs(2)).toBe(2_000);
    expect(minutesToMs(30)).toBe(1_800_000);
    expect(hoursToMs(8)).toBe(28_800_000);
    expect(daysToMs(7)).toBe(604_800_000);
  });

  it('converts kilobytes to bytes', () => {
    expect(kilobytesToBytes(10)).toBe(10_240);
  });
});
