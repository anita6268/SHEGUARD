import { describe, it, expect } from 'vitest';
import {
  buildSosEmailHtml,
  buildMissedCheckinEmailHtml,
  buildSosResolvedEmailHtml,
} from './notification.service.js';

// ---------------------------------------------------------------------------
// Mock data helpers
// ---------------------------------------------------------------------------

function makeUser(overrides = {}) {
  return {
    name: 'Alex Rivera',
    email: 'alex@example.com',
    ...overrides,
  };
}

function makeJourney(overrides = {}) {
  return {
    name: 'Morning Run',
    destination: 'Riverside Park',
    startedAt: new Date('2025-01-15T08:00:00Z'),
    lastCheckIn: new Date('2025-01-15T08:20:00Z'),
    ...overrides,
  };
}

// ---------------------------------------------------------------------------
// buildSosEmailHtml
// ---------------------------------------------------------------------------

describe('buildSosEmailHtml', () => {
  it('includes emergency alert header and user name', () => {
    const html = buildSosEmailHtml(makeUser(), makeJourney());
    expect(html).toContain('SHEGUARD Emergency Alert');
    expect(html).toContain('Alex Rivera');
  });

  it('includes journey name and destination', () => {
    const html = buildSosEmailHtml(makeUser(), makeJourney());
    expect(html).toContain('Morning Run');
    expect(html).toContain('Riverside Park');
  });

  it('includes startedAt timestamp', () => {
    const html = buildSosEmailHtml(makeUser(), makeJourney());
    expect(html).toContain('Started at');
  });

  it('falls back safely when user or journey fields are missing', () => {
    const html = buildSosEmailHtml(null, null);
    expect(html).toContain('a SHEGUARD user');
    expect(html).toContain('unknown');
    expect(html).toContain('N/A');
  });
});

// ---------------------------------------------------------------------------
// buildMissedCheckinEmailHtml
// ---------------------------------------------------------------------------

describe('buildMissedCheckinEmailHtml', () => {
  it('includes missed check-in header (not SOS emergency)', () => {
    const html = buildMissedCheckinEmailHtml(makeUser(), makeJourney());
    expect(html).toContain('SHEGUARD Missed Check-in Alert');
    // Must NOT claim an SOS was triggered
    expect(html).not.toContain('activated the SOS');
    expect(html).not.toContain('Emergency Alert');
  });

  it('includes user name and journey details', () => {
    const html = buildMissedCheckinEmailHtml(makeUser(), makeJourney());
    expect(html).toContain('Alex Rivera');
    expect(html).toContain('Morning Run');
    expect(html).toContain('Riverside Park');
  });

  it('includes last check-in time', () => {
    const html = buildMissedCheckinEmailHtml(makeUser(), makeJourney());
    expect(html).toContain('Last check-in');
  });

  it('falls back safely when user or journey fields are missing', () => {
    const html = buildMissedCheckinEmailHtml(null, null);
    expect(html).toContain('a SHEGUARD user');
    expect(html).toContain('unknown');
    expect(html).toContain('N/A');
  });
});

// ---------------------------------------------------------------------------
// buildSosResolvedEmailHtml
// ---------------------------------------------------------------------------

describe('buildSosResolvedEmailHtml', () => {
  it('includes resolved header', () => {
    const html = buildSosResolvedEmailHtml(makeUser(), makeJourney());
    expect(html).toContain('SHEGUARD Emergency Resolved');
  });

  it('states the emergency was resolved (not activated)', () => {
    const html = buildSosResolvedEmailHtml(makeUser(), makeJourney());
    expect(html).toContain('has resolved the SOS emergency alert');
    expect(html).not.toContain('has activated the SOS');
  });

  it('includes user name and journey details', () => {
    const html = buildSosResolvedEmailHtml(makeUser(), makeJourney());
    expect(html).toContain('Alex Rivera');
    expect(html).toContain('Morning Run');
    expect(html).toContain('Riverside Park');
  });

  it('falls back safely when user or journey fields are missing', () => {
    const html = buildSosResolvedEmailHtml(null, null);
    expect(html).toContain('a SHEGUARD user');
    expect(html).toContain('unknown');
  });
});
