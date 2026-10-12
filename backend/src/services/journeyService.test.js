import { describe, it, expect, vi, beforeEach } from 'vitest';
import { resolveJourney, completeJourney, cancelJourney, transitionJourney, canTransition } from './journeyService.js';

// --- Mocks ---
const mockAddEvent = vi.hoisted(() => vi.fn());
const mockNotifyJourneyUpdate = vi.hoisted(() => vi.fn());
const mockNotifyGuardians = vi.hoisted(() => vi.fn());

const mockEmergencyUpdate = vi.hoisted(() => vi.fn());
const mockJourneySave = vi.hoisted(() => vi.fn().mockResolvedValue(undefined));
const mockJourneyFindOne = vi.hoisted(() => vi.fn());

vi.mock('./eventService.js', () => ({
  addEvent: (...args) => mockAddEvent(...args),
}));

vi.mock('../sockets/socketHandler.js', () => ({
  notifyJourneyUpdate: (...args) => mockNotifyJourneyUpdate(...args),
  notifyGuardians: (...args) => mockNotifyGuardians(...args),
}));

vi.mock('../models/Emergency.js', () => ({
  default: { findByIdAndUpdate: (...args) => mockEmergencyUpdate(...args) },
}));

vi.mock('../models/SafetyJourney.js', () => ({
  default: { findOne: (...args) => mockJourneyFindOne(...args) },
}));

function makeJourney(overrides = {}) {
  return {
    _id: 'journey-123', user: 'user-abc', name: 'Test Journey',
    destination: 'Test Destination', status: 'EMERGENCY',
    expectedArrival: new Date(Date.now() + 60 * 60 * 1000),
    startedAt: new Date(Date.now() - 30 * 60 * 1000),
    completedAt: null, cancelledAt: null, resolvedAt: null,
    nextCheckIn: new Date(Date.now() - 10 * 1000), // past — would show "Overdue"
    gracePeriodEnd: new Date(Date.now() - 5 * 1000),
    lastCheckIn: new Date(Date.now() - 15 * 60 * 1000),
    emergency: 'emergency-1',
    save: mockJourneySave,
    ...overrides,
  };
}

function resetMocks() {
  mockAddEvent.mockReset(); mockNotifyJourneyUpdate.mockReset();
  mockNotifyGuardians.mockReset(); mockEmergencyUpdate.mockReset();
  mockJourneySave.mockReset(); mockJourneySave.mockResolvedValue(undefined);
  mockJourneyFindOne.mockReset();
}

// --- Tests ---

describe('resolveJourney', () => {
  beforeEach(() => resetMocks());

  it('clears nextCheckIn and gracePeriodEnd', async () => {
    const journey = makeJourney({ status: 'EMERGENCY' });
    expect(journey.nextCheckIn).not.toBeNull();
    mockJourneyFindOne.mockResolvedValue(journey);

    const result = await resolveJourney('journey-123', 'user-abc');

    expect(journey.nextCheckIn).toBeNull();
    expect(journey.gracePeriodEnd).toBeNull();
    expect(journey.status).toBe('RESOLVED');
    expect(journey.resolvedAt).toBeInstanceOf(Date);
    expect(mockJourneySave).toHaveBeenCalled();
  });

  it('does NOT leave nextCheckIn set (prevents "Overdue" display)', async () => {
    const journey = makeJourney({ status: 'EMERGENCY' });
    mockJourneyFindOne.mockResolvedValue(journey);

    await resolveJourney('journey-123', 'user-abc');

    expect(journey.nextCheckIn).toBeNull();
  });

  it('resolves the associated emergency record', async () => {
    const journey = makeJourney({ status: 'EMERGENCY', emergency: 'emergency-1' });
    mockJourneyFindOne.mockResolvedValue(journey);
    mockEmergencyUpdate.mockResolvedValue({ status: 'RESOLVED' });

    await resolveJourney('journey-123', 'user-abc');

    expect(mockEmergencyUpdate).toHaveBeenCalledWith(
      'emergency-1',
      expect.objectContaining({ status: 'RESOLVED' })
    );
  });

  it('works without an emergency reference', async () => {
    const journey = makeJourney({ status: 'EMERGENCY', emergency: null });
    mockJourneyFindOne.mockResolvedValue(journey);

    await resolveJourney('journey-123', 'user-abc');
    expect(journey.status).toBe('RESOLVED');
    expect(mockEmergencyUpdate).not.toHaveBeenCalled();
  });

  it('throws if journey is not in EMERGENCY status', async () => {
    const journey = makeJourney({ status: 'ACTIVE' });
    mockJourneyFindOne.mockResolvedValue(journey);

    await expect(resolveJourney('journey-123', 'user-abc')).rejects.toThrow(
      'Only EMERGENCY journeys can be resolved'
    );
    expect(journey.status).toBe('ACTIVE');
  });

  it('emits journey:resolved notification to guardians', async () => {
    const journey = makeJourney({ status: 'EMERGENCY' });
    mockJourneyFindOne.mockResolvedValue(journey);

    await resolveJourney('journey-123', 'user-abc');

    expect(mockNotifyGuardians).toHaveBeenCalledWith(
      journey,
      expect.objectContaining({
        type: 'journey:resolved',
        payload: expect.objectContaining({ status: 'RESOLVED' }),
      })
    );
  });
});

describe('completeJourney', () => {
  beforeEach(() => resetMocks());

  it('clears nextCheckIn', async () => {
    const journey = makeJourney({
      status: 'ACTIVE',
      nextCheckIn: new Date(Date.now() + 30 * 60 * 1000),
    });
    mockJourneyFindOne.mockResolvedValue(journey);

    await completeJourney('journey-123', 'user-abc');

    expect(journey.nextCheckIn).toBeNull();
    expect(journey.status).toBe('COMPLETED');
    expect(journey.completedAt).toBeInstanceOf(Date);
  });
});

describe('cancelJourney', () => {
  beforeEach(() => resetMocks());

  it('clears nextCheckIn', async () => {
    const journey = makeJourney({
      status: 'ACTIVE',
      nextCheckIn: new Date(Date.now() + 30 * 60 * 1000),
    });
    mockJourneyFindOne.mockResolvedValue(journey);

    await cancelJourney('journey-123', 'user-abc');

    expect(journey.nextCheckIn).toBeNull();
    expect(journey.status).toBe('CANCELLED');
    expect(journey.cancelledAt).toBeInstanceOf(Date);
  });
});

describe('canTransition', () => {
  it('allows EMERGENCY -> RESOLVED', () => {
    expect(canTransition('EMERGENCY', 'RESOLVED')).toBe(true);
  });

  it('rejects EMERGENCY -> COMPLETED', () => {
    expect(canTransition('EMERGENCY', 'COMPLETED')).toBe(false);
  });

  it('allows RESOLVED -> COMPLETED', () => {
    expect(canTransition('RESOLVED', 'COMPLETED')).toBe(true);
  });

  it('allows RESOLVED -> ACTIVE', () => {
    expect(canTransition('RESOLVED', 'ACTIVE')).toBe(true);
  });

  it('rejects EMERGENCY -> RESOLVED via transitionJourney if not emergency', async () => {
    const journey = makeJourney({ status: 'ACTIVE' });
    mockJourneyFindOne.mockResolvedValue(journey);
    await expect(transitionJourney(journey, 'RESOLVED')).rejects.toThrow('Invalid transition');
  });
});

describe('overdue resolution regression', () => {
  beforeEach(() => resetMocks());

  it('clears overdue nextCheckIn when journey is resolved', async () => {
    const journey = makeJourney({
      status: 'EMERGENCY',
      nextCheckIn: new Date(Date.now() - 1000),
      expectedArrival: new Date(Date.now() - 1000),
    });
    mockJourneyFindOne.mockResolvedValue(journey);

    const beforeResolve = journey.nextCheckIn;
    expect(beforeResolve).not.toBeNull();

    await resolveJourney('journey-123', 'user-abc');

    expect(journey.nextCheckIn).toBeNull();
  });
});

