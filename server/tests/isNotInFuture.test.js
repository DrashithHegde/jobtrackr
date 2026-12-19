import { describe, it, expect } from 'vitest';

const { isNotInFuture } = require('../src/utils/isNotInFuture');

// Fixed "now": 02:21 on 20 Dec in India (UTC+5:30) is still 19 Dec in UTC.
const NOW_IN_INDIA = Date.parse('2026-12-19T20:51:00Z');

describe('isNotInFuture', () => {
  it("accepts today's calendar date for a user ahead of UTC", () => {
    // A date input sends "2026-12-20", which parses as midnight UTC: 3h09m after "now".
    expect(isNotInFuture(new Date('2026-12-20'), NOW_IN_INDIA)).toBe(true);
  });

  it('accepts past dates', () => {
    expect(isNotInFuture(new Date('2026-11-01'), NOW_IN_INDIA)).toBe(true);
  });

  it('rejects dates beyond the furthest timezone (UTC+14)', () => {
    expect(isNotInFuture(new Date('2026-12-21'), NOW_IN_INDIA)).toBe(false);
  });
});
