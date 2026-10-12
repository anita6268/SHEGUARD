import { describe, it, expect, vi, beforeEach } from 'vitest';
import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';

// --- Mocks ---

// react-router-dom
const mockNavigate = vi.fn();
vi.mock('react-router-dom', () => ({
  useParams: () => ({ id: 'journey-123' }),
  useNavigate: () => mockNavigate,
}));

// framer-motion — Proxy returns a pass-through component for any motion.* key
vi.mock('framer-motion', () => {
  const PassThrough = ({ children }) => children || null;
  return {
    motion: new Proxy({}, { get: () => PassThrough }),
    AnimatePresence: ({ children }) => children || null,
  };
});

// journey store — we control currentJourney, timeline, and actions
const mockJourneyStore = {
  currentJourney: null,
  timeline: [],
  loading: false,
  error: null,
  fetchJourney: vi.fn().mockResolvedValue(undefined),
  fetchTimeline: vi.fn().mockResolvedValue(undefined),
  startJourney: vi.fn().mockResolvedValue(),
  completeJourney: vi.fn().mockResolvedValue(),
  cancelJourney: vi.fn().mockResolvedValue(),
  resolveJourney: vi.fn().mockResolvedValue(),
  checkIn: vi.fn().mockResolvedValue(),
  triggerSOS: vi.fn().mockResolvedValue(),
  updateActiveJourney: vi.fn(),
};

vi.mock('../store/journeyStore', () => ({
  __esModule: true,
  default: () => mockJourneyStore,
}));

// toast store
vi.mock('../store/toastStore', () => ({
  __esModule: true,
  default: () => ({ addToast: vi.fn() }),
}));

// socket
vi.mock('../hooks/useSocket', () => ({
  useSocket: vi.fn(),
}));

vi.mock('../services/socketService', () => ({
  getSocket: () => ({ on: vi.fn(), off: vi.fn() }),
}));

// Mock child components that have complex dependency trees, but let Timeline
// render with real implementation so we can verify event rendering.
vi.mock('../components/ShieldStatus', () => ({
  __esModule: true,
  default: ({ journey }) =>
    React.createElement('div', { 'data-testid': 'shield-status' }, `Shield: ${journey.status}`),
}));

vi.mock('../components/SOSButton', () => ({
  __esModule: true,
  default: () => React.createElement('div', { 'data-testid': 'sos-button' }, 'SOS Button'),
}));

vi.mock('../components/Loader', () => ({
  __esModule: true,
  default: () => React.createElement('div', { 'data-testid': 'loader' }, 'Loading'),
}));

vi.mock('../components/ConfirmDialog', () => ({
  __esModule: true,
  default: () => null,
}));

import JourneyDetailPage from '../pages/JourneyDetailPage';

// --- Helpers ---

function makeJourney(status = 'RESOLVED', overrides = {}) {
  const now = Date.now();
  const base = {
    _id: 'journey-123',
    name: 'Evening Walk',
    destination: 'Home',
    startLocation: 'Office',
    status,
    createdAt: new Date(now - 3 * 60 * 60 * 1000),
    expectedArrival: new Date(now - 30 * 60 * 1000), // past
    startedAt: new Date(now - 2 * 60 * 60 * 1000),
    completedAt: null,
    cancelledAt: null,
    resolvedAt: status === 'RESOLVED' ? new Date(now - 60 * 1000) : null,
    nextCheckIn: null,
    lastCheckIn: new Date(now - 90 * 60 * 1000),
    lastLocation: { lat: 40.7128, lng: -74.006 },
    guardians: [{ _id: 'g1', name: 'Mom', relationship: 'Parent', active: true }],
    emergency: null,
    checkInIntervalMin: 30,
  };

  if (['ACTIVE', 'CHECK_IN_REQUIRED', 'ATTENTION_NEEDED', 'EMERGENCY'].includes(status)) {
    base.nextCheckIn = new Date(now + 15 * 60 * 1000);
  }

  return { ...base, ...overrides };
}

function makeTimelineEvents() {
  const now = Date.now();
  return [
    { kind: 'event', type: 'journey_started', message: 'Journey started', createdAt: new Date(now - 2 * 60 * 60 * 1000) },
    { kind: 'checkin', type: 'checkin_safe', status: 'safe', message: 'Checked in - I am safe', createdAt: new Date(now - 90 * 60 * 1000) },
    { kind: 'event', type: 'journey_resolved', message: 'Journey resolved', createdAt: new Date(now - 60 * 1000) },
  ];
}

async function renderPage() {
  render(<JourneyDetailPage />);
  // Wait for the async useEffect to finish loading (setLoading(false))
  await waitFor(() => {
    expect(screen.getByText('Evening Walk')).toBeInTheDocument();
  });
}

// --- Regression tests ---

describe('JourneyDetailPage — Resolved journey stale timer regression', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockJourneyStore.currentJourney = makeJourney('RESOLVED');
    mockJourneyStore.timeline = [];
    mockJourneyStore.fetchJourney = vi.fn().mockResolvedValue(undefined);
    mockJourneyStore.fetchTimeline = vi.fn().mockResolvedValue(undefined);
  });

  it('RESOLVED: does NOT show "Next Check-in" label', async () => {
    mockJourneyStore.currentJourney = makeJourney('RESOLVED');
    await renderPage();
    expect(screen.queryByText('Next Check-in')).not.toBeInTheDocument();
  });

  it('RESOLVED: does NOT show "Time Remaining" label', async () => {
    mockJourneyStore.currentJourney = makeJourney('RESOLVED');
    await renderPage();
    expect(screen.queryByText('Time Remaining')).not.toBeInTheDocument();
  });

  it('RESOLVED: does NOT show "Last Check-in" label (terminal branch only)', async () => {
    mockJourneyStore.currentJourney = makeJourney('RESOLVED');
    await renderPage();
    expect(screen.queryByText('Last Check-in')).not.toBeInTheDocument();
  });

  it('RESOLVED: does NOT show "Overdue" in Status card (even with stale past nextCheckIn)', async () => {
    // Stale data: nextCheckIn and expectedArrival are in the past.
    // If the active-view branch were incorrectly shown, timeRemaining() would
    // return "Overdue" for these past timestamps.
    const journey = makeJourney('RESOLVED', {
      nextCheckIn: new Date(Date.now() - 10 * 1000),
      expectedArrival: new Date(Date.now() - 30 * 60 * 1000),
    });
    mockJourneyStore.currentJourney = journey;
    await renderPage();
    const statusCard = screen.getByText('Status').closest('.glass-card');
    expect(statusCard).not.toHaveTextContent('Overdue');
    expect(statusCard).not.toHaveTextContent('Next Check-in');
    expect(statusCard).not.toHaveTextContent('Time Remaining');
  });

  it('RESOLVED: does NOT show "Overdue" anywhere in the entire document', async () => {
    const journey = makeJourney('RESOLVED', {
      nextCheckIn: new Date(Date.now() - 10 * 1000),
      expectedArrival: new Date(Date.now() - 30 * 60 * 1000),
    });
    mockJourneyStore.currentJourney = journey;
    await renderPage();
    expect(screen.queryByText('Overdue')).not.toBeInTheDocument();
  });

  it('RESOLVED: shows "Journey Status" label with "Journey Resolved" value', async () => {
    mockJourneyStore.currentJourney = makeJourney('RESOLVED');
    await renderPage();
    expect(screen.getByText('Journey Status')).toBeInTheDocument();
    expect(screen.getByText('Journey Resolved')).toBeInTheDocument();
  });

  it('RESOLVED: does NOT show progress bar', async () => {
    mockJourneyStore.currentJourney = makeJourney('RESOLVED');
    await renderPage();
    expect(screen.queryByText('Journey Progress')).not.toBeInTheDocument();
  });

  it('RESOLVED: does NOT show SOS button', async () => {
    mockJourneyStore.currentJourney = makeJourney('RESOLVED');
    await renderPage();
    expect(screen.queryByTestId('sos-button')).not.toBeInTheDocument();
  });

  it('COMPLETED: does NOT show "Next Check-in" or "Time Remaining"', async () => {
    mockJourneyStore.currentJourney = makeJourney('COMPLETED');
    await renderPage();
    expect(screen.queryByText('Next Check-in')).not.toBeInTheDocument();
    expect(screen.queryByText('Time Remaining')).not.toBeInTheDocument();
    expect(screen.getByText('Journey Completed')).toBeInTheDocument();
  });

  it('CANCELLED: does NOT show "Next Check-in" or "Time Remaining"', async () => {
    mockJourneyStore.currentJourney = makeJourney('CANCELLED');
    await renderPage();
    expect(screen.queryByText('Next Check-in')).not.toBeInTheDocument();
        expect(screen.queryByText('Time Remaining')).not.toBeInTheDocument();
    expect(screen.getByText('Journey Cancelled')).toBeInTheDocument();
  });
});

describe('JourneyDetailPage — Active journey timers display', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockJourneyStore.fetchJourney = vi.fn().mockResolvedValue(undefined);
    mockJourneyStore.fetchTimeline = vi.fn().mockResolvedValue(undefined);
  });

  it('ACTIVE: shows "Next Check-in" with timer value', async () => {
    mockJourneyStore.currentJourney = makeJourney('ACTIVE');
    await renderPage();
    expect(screen.getByText('Next Check-in')).toBeInTheDocument();
  });

  it('ACTIVE: shows "Time Remaining" label', async () => {
    mockJourneyStore.currentJourney = makeJourney('ACTIVE');
    await renderPage();
    expect(screen.getByText('Time Remaining')).toBeInTheDocument();
  });

  it('ACTIVE: shows "Last Check-in" label', async () => {
    mockJourneyStore.currentJourney = makeJourney('ACTIVE');
    await renderPage();
    expect(screen.getByText('Last Check-in')).toBeInTheDocument();
  });

  it('ACTIVE: shows progress bar', async () => {
    mockJourneyStore.currentJourney = makeJourney('ACTIVE');
    await renderPage();
    expect(screen.getByText('Journey Progress')).toBeInTheDocument();
  });

  it('ACTIVE: shows SOS button', async () => {
    mockJourneyStore.currentJourney = makeJourney('ACTIVE');
    await renderPage();
    expect(screen.getByTestId('sos-button')).toBeInTheDocument();
  });
});

describe('JourneyDetailPage — Timeline rendering integration', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockJourneyStore.currentJourney = makeJourney('RESOLVED');
    mockJourneyStore.fetchJourney = vi.fn().mockResolvedValue(undefined);
    mockJourneyStore.fetchTimeline = vi.fn().mockResolvedValue(undefined);
  });

  it('renders timeline events with correct labels for a resolved journey', async () => {
    mockJourneyStore.timeline = makeTimelineEvents();
    await renderPage();
    expect(screen.getByText('Journey started')).toBeInTheDocument();
    expect(screen.getByText('Checked in - I am safe')).toBeInTheDocument();
    expect(screen.getByText('Journey resolved')).toBeInTheDocument();
  });

  it('shows "No events yet" when timeline is empty', async () => {
    mockJourneyStore.timeline = [];
    await renderPage();
    expect(screen.getByText('No events yet.')).toBeInTheDocument();
  });

  it('renders each SOS event separately (no dedup)', async () => {
    const now = Date.now();
    mockJourneyStore.timeline = [
      { kind: 'event', type: 'sos_activated', message: 'SOS activated', createdAt: new Date(now - 60000) },
      { kind: 'event', type: 'sos_activated', message: 'SOS activated', createdAt: new Date(now - 30000) },
      { kind: 'event', type: 'emergency_resolved', message: 'Emergency resolved', createdAt: new Date(now - 1000) },
    ];
    mockJourneyStore.currentJourney = makeJourney('EMERGENCY');
    await renderPage();
    expect(screen.getAllByText('SOS activated')).toHaveLength(2);
    expect(screen.getByText('Emergency resolved')).toBeInTheDocument();
  });

  it('renders checkin events with checkinLabelMap labels', async () => {
    const now = Date.now();
    mockJourneyStore.timeline = [
      { kind: 'checkin', type: 'checkin_help', message: 'Requested help', createdAt: new Date(now - 60000) },
    ];
    await renderPage();
    expect(screen.getByText('Requested help')).toBeInTheDocument();
  });
});

describe('JourneyDetailPage — React key warning regression for guardians', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockJourneyStore.error = null;
    mockJourneyStore.currentJourney = makeJourney('RESOLVED');
    mockJourneyStore.timeline = [];
    mockJourneyStore.fetchJourney = vi.fn().mockResolvedValue(undefined);
    mockJourneyStore.fetchTimeline = vi.fn().mockResolvedValue(undefined);
  });

  it('does NOT emit a React key warning when guardians are unpopulated (string IDs)', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // Simulate guardians returned as raw ObjectId strings (not populated).
    // When g is a string, g._id is undefined — this previously caused
    // "Each child in a list should have a unique 'key' prop" warnings.
    mockJourneyStore.currentJourney = makeJourney('RESOLVED', {
      guardians: ['guardian-oid-1', 'guardian-oid-2'],
    });

    await renderPage();

    const keyWarnings = consoleErrorSpy.mock.calls.filter(
      (args) => args[0] && typeof args[0] === 'string' && args[0].includes('unique \'key\' prop')
    );
    expect(keyWarnings).toHaveLength(0);
    consoleErrorSpy.mockRestore();
  });
});



