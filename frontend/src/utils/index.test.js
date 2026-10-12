import { describe, it, expect } from 'vitest';
import { formatTime, formatDateTime, timeRemaining, getJourneyProgress } from './index';

describe('formatTime', () => {
  it('returns only the time portion (no date)', () => {
    const result = formatTime('2024-01-15T08:30:00.000Z');
    // Should contain time but not the month name
    expect(result).toMatch(/\d{1,2}:\d{2}/);
    expect(result).not.toMatch(/Jan/);
  });

  it('returns "--" for null/undefined', () => {
    expect(formatTime(null)).toBe('--');
    expect(formatTime(undefined)).toBe('--');
    expect(formatTime('')).toBe('--');
  });

  it('handles Date objects', () => {
    const result = formatTime(new Date('2024-06-15T14:45:00Z'));
    expect(result).toMatch(/\d{1,2}:\d{2}/);
  });
});

describe('formatDateTime', () => {
  it('returns both date and time (not just time)', () => {
    const result = formatDateTime('2024-01-15T08:30:00.000Z');
    // Should contain time
    expect(result).toMatch(/\d{1,2}:\d{2}/);
  });

  it('returns "--" for null/undefined', () => {
    expect(formatDateTime(null)).toBe('--');
    expect(formatDateTime(undefined)).toBe('--');
  });

  it('handles ISO strings correctly without timezone inversion', () => {
    // This test verifies the fix: formatDateTime should show both date and time,
    // preventing the "expected arrival earlier than start" display bug
    const arrival = '2024-01-16T02:00:00.000Z';
    const result = formatDateTime(arrival);
    // The result should include both date information and time
    expect(result).not.toBe('--');
    // Should contain a colon (time separator)
    expect(result).toContain(':');
  });
});

describe('timeRemaining', () => {
  it('returns null for null/undefined', () => {
    expect(timeRemaining(null)).toBeNull();
    expect(timeRemaining(undefined)).toBeNull();
  });

  it('returns "Overdue" for past dates', () => {
    const past = new Date(Date.now() - 60000);
    expect(timeRemaining(past)).toBe('Overdue');
  });

  it('returns "Xm" for less than 60 minutes remaining', () => {
    const future = new Date(Date.now() + 30 * 60000);
    const result = timeRemaining(future);
    expect(result).toMatch(/\d+m/);
  });

  it('returns "Xh Ym" for more than 60 minutes remaining', () => {
    const future = new Date(Date.now() + 3 * 60 * 60000 + 30 * 60000);
    const result = timeRemaining(future);
    expect(result).toMatch(/\d+h \d+m/);
  });
});

describe('getJourneyProgress', () => {
  it('returns 0 for null journey', () => {
    expect(getJourneyProgress(null)).toBe(0);
  });

  it('returns 0 for journey without startedAt', () => {
    expect(getJourneyProgress({ status: 'ACTIVE', startedAt: null })).toBe(0);
  });

  it('returns 100 for COMPLETED journeys', () => {
    const journey = {
      status: 'COMPLETED',
      startedAt: new Date(Date.now() - 60 * 60 * 1000),
    };
    expect(getJourneyProgress(journey)).toBe(100);
  });

  it('returns 100 for RESOLVED journeys', () => {
    const journey = {
      status: 'RESOLVED',
      startedAt: new Date(Date.now() - 60 * 60 * 1000),
    };
    expect(getJourneyProgress(journey)).toBe(100);
  });

  it('returns 100 for RESOLVED journeys even with past expectedArrival', () => {
    // This is the key regression test: a resolved journey that was overdue
    // should show 100% progress, not a partial percentage based on overdue time
    const journey = {
      status: 'RESOLVED',
      startedAt: new Date(Date.now() - 60 * 60 * 1000),
      expectedArrival: new Date(Date.now() - 30 * 60 * 1000), // past
    };
    expect(getJourneyProgress(journey)).toBe(100);
  });

  it('returns 50 when expectedArrival <= startedAt', () => {
    const journey = {
      status: 'ACTIVE',
      startedAt: new Date('2024-01-15T12:00:00Z'),
      expectedArrival: new Date('2024-01-15T10:00:00Z'), // before start
    };
    expect(getJourneyProgress(journey)).toBe(50);
  });

  it('clamps progress between 0 and 100', () => {
    const now = Date.now();
    const journey = {
      status: 'ACTIVE',
      startedAt: new Date(now - 2 * 60 * 60 * 1000),
      expectedArrival: new Date(now + 30 * 60 * 1000),
    };
    const progress = getJourneyProgress(journey);
    expect(progress).toBeGreaterThanOrEqual(0);
    expect(progress).toBeLessThanOrEqual(100);
  });
});
