import { describe, it, expect, vi, beforeEach } from 'vitest';
import { checkDueJourneys } from './escalationService.js';
import { ESCALATION_TIMEOUT_MIN } from '../config/env.js';

// ---------------------------------------------------------------------------
// Mock modules
// ---------------------------------------------------------------------------

const mockTriggerSOS = vi.hoisted(() => vi.fn());
const mockAddEvent = vi.hoisted(() => vi.fn());
const mockAddAuditEvent = vi.hoisted(() => vi.fn());
const mockNotifyJourneyUpdate = vi.hoisted(() => vi.fn());
const mockNotifyGuardians = vi.hoisted(() => vi.fn());
const mockSendNotification = vi.hoisted(() => vi.fn());
const mockUserFindById = vi.hoisted(() => vi.fn());

vi.mock('./checkInService.js', () => ({
  triggerSOS: (...args) => mockTriggerSOS(...args),
}));

vi.mock('./eventService.js', () => ({
  addEvent: (...args) => mockAddEvent(...args),
}));

vi.mock('../utils/auditLog.js', () => ({
  addAuditEvent: (...args) => mockAddAuditEvent(...args),
}));

vi.mock('../sockets/socketHandler.js', () => ({
  notifyJourneyUpdate: (...args) => mockNotifyJourneyUpdate(...args),
  notifyGuardians: (...args) => mockNotifyGuardians(...args),
}));

vi.mock('./notification.service.js', () => ({
  sendNotification: (...args) => mockSendNotification(...args),
}));

vi.mock('../models/User.js', () => ({
  default: { findById: (...args) => mockUserFindById(...args) },
}));

// SafetyJourney mock
const mockModel = vi.hoisted(() => ({
  find: vi.fn(),
  findOneAndUpdate: vi.fn(),
  findById: vi.fn(),
  updateOne: vi.fn(),
}));

vi.mock('../models/SafetyJourney.js', () => ({
  default: mockModel,
}));

const mockFind = mockModel.find;
const mockFindOneAndUpdate = mockModel.findOneAndUpdate;
const mockFindById = mockModel.findById;
const mockUpdateOne = mockModel.updateOne;

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeJourney(overrides = {}) {
  return {
    _id: 'journey-123',
    user: 'user-abc',
    status: 'ATTENTION_NEEDED',
    emergency: null,
    escalating: false,
    attentionNeededAt: new Date(Date.now() - 15 * 60 * 1000),
    gracePeriodEnd: null,
    nextCheckIn: null,
    lastCheckIn: new Date(Date.now() - 30 * 60 * 1000),
    lastLocation: { lat: 40.7, lng: -74.0 },
    name: 'Evening Walk',
    destination: 'Central Park',
    startedAt: new Date(Date.now() - 60 * 60 * 1000),
    save: vi.fn().mockResolvedValue(undefined),
    ...overrides,
  };
}

function resetMocks() {
  mockTriggerSOS.mockReset();
  mockAddEvent.mockReset();
  mockAddAuditEvent.mockReset();
  mockNotifyJourneyUpdate.mockReset();
  mockNotifyGuardians.mockReset();
  mockSendNotification.mockReset();
  mockUserFindById.mockReset();
  mockFind.mockReset();
  mockFindOneAndUpdate.mockReset();
  mockFindById.mockReset();
  mockUpdateOne.mockReset();
}

// Per-phase mock results: setupPhases(p1, p2, p3)
function setupPhases(p1 = [], p2 = [], p3 = []) {
  mockFind
    .mockReturnValueOnce({ populate: vi.fn(() => Promise.resolve(p1)) })
    .mockReturnValueOnce({ populate: vi.fn(() => Promise.resolve(p2)) })
    .mockReturnValueOnce({ populate: vi.fn(() => Promise.resolve(p3)) });
}

// ---------------------------------------------------------------------------
// Tests
// ---------------------------------------------------------------------------

describe('checkDueJourneys Phase 3 auto-escalation', () => {
  beforeEach(() => {
    resetMocks();
    mockUserFindById.mockResolvedValue({ name: 'Test User', email: 'test@example.com' });
    mockTriggerSOS.mockResolvedValue({
      journey: {}, emergency: { _id: 'emergency-1' }, duplicate: false,
    });
  });

  describe('threshold timing', () => {
    it('escalates when attentionNeededAt is older than timeout', async () => {
      const j = makeJourney({
        attentionNeededAt: new Date(Date.now() - (ESCALATION_TIMEOUT_MIN + 5) * 60 * 1000),
      });
      setupPhases([], [], [j]);
      mockFindOneAndUpdate.mockResolvedValue({ ...j, escalating: true });
      mockFindById.mockReturnValue({ populate: vi.fn().mockResolvedValue(j) });
      await checkDueJourneys();
      expect(mockTriggerSOS).toHaveBeenCalledTimes(1);
      expect(mockTriggerSOS).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'ATTENTION_NEEDED' }),
        'user-abc',
        expect.objectContaining({ lat: 40.7 })
      );
    });

    it('does NOT escalate when attentionNeededAt is within timeout', async () => {
      const j = makeJourney({
        attentionNeededAt: new Date(Date.now() - (ESCALATION_TIMEOUT_MIN - 3) * 60 * 1000),
      });
      setupPhases([], [], [j]);
      mockFindOneAndUpdate.mockResolvedValue(null);
      await checkDueJourneys();
      expect(mockTriggerSOS).not.toHaveBeenCalled();
    });
  });

  describe('eligible statuses', () => {
    it('does NOT escalate EMERGENCY journeys', async () => {
      setupPhases([], [], [makeJourney({ status: 'EMERGENCY' })]);
      await checkDueJourneys();
      expect(mockTriggerSOS).not.toHaveBeenCalled();
    });

    it('does NOT escalate RESOLVED journeys', async () => {
      setupPhases([], [], [makeJourney({ status: 'RESOLVED' })]);
      await checkDueJourneys();
      expect(mockTriggerSOS).not.toHaveBeenCalled();
    });

    it('does NOT escalate COMPLETED journeys', async () => {
      setupPhases([], [], [makeJourney({ status: 'COMPLETED' })]);
      await checkDueJourneys();
      expect(mockTriggerSOS).not.toHaveBeenCalled();
    });

    it('does NOT escalate CANCELLED journeys', async () => {
      setupPhases([], [], [makeJourney({ status: 'CANCELLED' })]);
      await checkDueJourneys();
      expect(mockTriggerSOS).not.toHaveBeenCalled();
    });

    it('does NOT escalate journeys with existing emergency ref', async () => {
      setupPhases([], [], [makeJourney({ emergency: 'existing-em-id' })]);
      await checkDueJourneys();
      expect(mockTriggerSOS).not.toHaveBeenCalled();
    });
  });
  describe('duplicate cron runs', () => {
    it('does not escalate the same journey twice on consecutive runs', async () => {
      const j = makeJourney();
      setupPhases([], [], [j]);
      mockFindOneAndUpdate.mockResolvedValue({ ...j, escalating: true });
      mockFindById.mockReturnValue({ populate: vi.fn().mockResolvedValue(j) });
      await checkDueJourneys();
      expect(mockTriggerSOS).toHaveBeenCalledTimes(1);

      mockFindOneAndUpdate.mockResolvedValue(null);
      setupPhases([], [], [j]);
      await checkDueJourneys();
      expect(mockTriggerSOS).toHaveBeenCalledTimes(1);
    });

    it('skips escalation if atomic claim fails (concurrent)', async () => {
      setupPhases([], [], [makeJourney()]);
      mockFindOneAndUpdate.mockResolvedValue(null);
      await checkDueJourneys();
      expect(mockTriggerSOS).not.toHaveBeenCalled();
    });
  });

  describe('existing emergencies', () => {
    it('triggerSOS duplicate=true: no auto_escalation event logged', async () => {
      const j = makeJourney();
      setupPhases([], [], [j]);
      mockFindOneAndUpdate.mockResolvedValue({ ...j, escalating: true });
      mockFindById.mockReturnValue({ populate: vi.fn().mockResolvedValue(j) });
      mockTriggerSOS.mockResolvedValue({
        journey: {}, emergency: { _id: 'e1' }, duplicate: true,
      });
      await checkDueJourneys();
      expect(mockTriggerSOS).toHaveBeenCalledTimes(1);
      expect(mockAddEvent).not.toHaveBeenCalledWith(
        expect.anything(), expect.anything(), 'auto_escalation',
        expect.anything(), expect.anything()
      );
    });
  });

  describe('notification failures', () => {
    it('releases escalating claim if triggerSOS throws', async () => {
      const j = makeJourney();
      setupPhases([], [], [j]);
      mockFindOneAndUpdate.mockResolvedValue({ ...j, escalating: true });
      mockFindById.mockReturnValue({ populate: vi.fn().mockResolvedValue(j) });
      mockTriggerSOS.mockRejectedValue(new Error('Emergency creation failed'));
      await checkDueJourneys();
      expect(mockTriggerSOS).toHaveBeenCalledTimes(1);
      expect(mockUpdateOne).toHaveBeenCalledWith(
        { _id: j._id, escalating: true, status: 'ATTENTION_NEEDED', emergency: null }, { $set: { escalating: false } }
      );
    });

    it('does NOT escalate if user checked in (status changed)', async () => {
      const j = makeJourney();
      setupPhases([], [], [j]);
      mockFindOneAndUpdate.mockResolvedValue({ ...j, escalating: true });
      mockFindById.mockReturnValue({ populate: vi.fn().mockResolvedValue({ ...j, status: 'ACTIVE' }) });
      await checkDueJourneys();
      expect(mockTriggerSOS).not.toHaveBeenCalled();
      expect(mockUpdateOne).toHaveBeenCalledWith(
        { _id: j._id, escalating: true }, { $set: { escalating: false } }
      );
    });
  });

  describe('Phase 2 regression', () => {
    it('sends missed_checkin when grace period expires', async () => {
      const j = makeJourney({
        status: 'CHECK_IN_REQUIRED',
        gracePeriodEnd: new Date(Date.now() - 60 * 1000),
        attentionNeededAt: null,
      });
      setupPhases([], [j], []);
      mockUserFindById.mockResolvedValue({ name: 'Alex', email: 'a@t.com' });
      await checkDueJourneys();
      expect(j.attentionNeededAt).toBeInstanceOf(Date);
      expect(j.escalating).toBe(false);
      expect(j.save).toHaveBeenCalled();
      expect(mockSendNotification).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'missed_checkin' })
      );
    });
  });
});
