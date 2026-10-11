import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { sendWebPush } from './push.service.js';


const { mockSendNotification, mockSetVividDetails } = vi.hoisted(() => ({
  mockSendNotification: vi.fn(),
  mockSetVividDetails: vi.fn(),
}));

vi.mock('web-push', () => ({
  default: {
    setVapidDetails: mockSetVividDetails,
    sendNotification: mockSendNotification,
  },
}));

const { mockDeleteOne } = vi.hoisted(() => ({
  mockDeleteOne: vi.fn(),
}));

vi.mock('../../models/DeviceToken.js', () => ({
  default: {
    deleteOne: mockDeleteOne,
    find: vi.fn(),
  },
}));

function makeTokenDoc(o = {}) {
  return {
    _id: 'token-doc-id-1', token: 't-tok', provider: 'webpush',
    user: 'u1', valid: true,
    subscription: { endpoint: 'https://x/y' }, ...o,
  };
}

function makeWebPushError(sc, m = 'Push error') {
  const e = new Error(m); e.statusCode = sc; return e;
}

const sub = { endpoint: 'https://test.push.service/endpoint' };

describe('sendWebPush — expired subscription cleanup', () => {
  // Stub VAPID env vars so isWebPushConfigured() returns true in tests.
  // The real web-push module is mocked at the top; we only need the config
  // gate to pass so tests exercise the intended sendNotification code path.
  beforeEach(() => {
    vi.stubEnv('VAPID_PUBLIC_KEY', 'test-public-key');
    vi.stubEnv('VAPID_PRIVATE_KEY', 'test-private-key');
    vi.clearAllMocks();
    mockDeleteOne.mockResolvedValue({ deletedCount: 1 });
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe('HTTP 410 Gone', () => {
    it('returns not_configured http_410 and deletes token', async () => {
      mockSendNotification.mockRejectedValue(makeWebPushError(410, 'Gone'));
      const doc = makeTokenDoc();
      const r = await sendWebPush(sub, { title: 't', body: 'b' }, doc);
      expect(r.status).toBe('not_configured');
      expect(r.providerStatus).toBe('http_410');
      expect(mockDeleteOne).toHaveBeenCalledWith({ _id: 'token-doc-id-1' });
    });

    it('error mentions token deleted and 410', async () => {
      mockSendNotification.mockRejectedValue(makeWebPushError(410, 'Gone'));
      const r = await sendWebPush(sub, { title: 't', body: 'b' }, makeTokenDoc());
      expect(r.error).toContain('token deleted');
      expect(r.error).toContain('410');
    });
  });

  describe('HTTP 404 Not Found', () => {
    it('returns not_configured http_404 and deletes token', async () => {
      mockSendNotification.mockRejectedValue(makeWebPushError(404, 'Not Found'));
      const doc = makeTokenDoc();
      const r = await sendWebPush(sub, { title: 't', body: 'b' }, doc);
      expect(r.status).toBe('not_configured');
      expect(r.providerStatus).toBe('http_404');
      expect(mockDeleteOne).toHaveBeenCalledWith({ _id: 'token-doc-id-1' });
    });

    it('error mentions token deleted and 404', async () => {
      mockSendNotification.mockRejectedValue(makeWebPushError(404, 'Not Found'));
      const r = await sendWebPush(sub, { title: 't', body: 'b' }, makeTokenDoc());
      expect(r.error).toContain('token deleted');
      expect(r.error).toContain('404');
    });
  });
  describe('HTTP 403 Forbidden', () => {
    it('returns failed, does NOT delete token', async () => {
      mockSendNotification.mockRejectedValue(makeWebPushError(403, 'Forbidden'));
      const r = await sendWebPush(sub, { title: 't', body: 'b' }, makeTokenDoc());
      expect(r.status).toBe('failed');
      expect(mockDeleteOne).not.toHaveBeenCalled();
    });
  });

  describe('HTTP 500 Internal Server Error', () => {
    it('returns failed, does NOT delete token', async () => {
      mockSendNotification.mockRejectedValue(makeWebPushError(500, 'Internal Server Error'));
      const r = await sendWebPush(sub, { title: 't', body: 'b' }, makeTokenDoc());
      expect(r.status).toBe('failed');
      expect(mockDeleteOne).not.toHaveBeenCalled();
    });
  });

  describe('HTTP 503 Service Unavailable', () => {
    it('returns failed, does NOT delete token', async () => {
      mockSendNotification.mockRejectedValue(makeWebPushError(503, 'Service Unavailable'));
      const r = await sendWebPush(sub, { title: 't', body: 'b' }, makeTokenDoc());
      expect(r.status).toBe('failed');
      expect(mockDeleteOne).not.toHaveBeenCalled();
    });
  });

  describe('Non-HTTP error (no statusCode)', () => {
    it('returns failed with null providerStatus, does NOT delete', async () => {
      mockSendNotification.mockRejectedValue(new Error('Network unreachable'));
      const r = await sendWebPush(sub, { title: 't', body: 'b' }, makeTokenDoc());
      expect(r.status).toBe('failed');
      expect(r.providerStatus).toBeNull();
      expect(mockDeleteOne).not.toHaveBeenCalled();
    });
  });


  describe('Database failure during cleanup', () => {
    it('410 with DB failure: returns not_configured, does not throw', async () => {
      mockSendNotification.mockRejectedValue(makeWebPushError(410, 'Gone'));
      mockDeleteOne.mockRejectedValue(new Error('MongoDB connection lost'));
      const r = await sendWebPush(sub, { title: 't', body: 'b' }, makeTokenDoc());
      expect(r.status).toBe('not_configured');
      expect(r.providerStatus).toBe('http_410');
      expect(mockDeleteOne).toHaveBeenCalledTimes(1);
    });

    it('404 with DB failure: returns not_configured, does not throw', async () => {
      mockSendNotification.mockRejectedValue(makeWebPushError(404, 'Not Found'));
      mockDeleteOne.mockRejectedValue(new Error('MongoDB connection lost'));
      const r = await sendWebPush(sub, { title: 't', body: 'b' }, makeTokenDoc());
      expect(r.status).toBe('not_configured');
      expect(r.providerStatus).toBe('http_404');
      expect(mockDeleteOne).toHaveBeenCalledTimes(1);
    });

    it('DB failure does not override providerStatus', async () => {
      mockSendNotification.mockRejectedValue(makeWebPushError(410, 'Gone'));
      mockDeleteOne.mockRejectedValue(new Error('MongoDB connection lost'));
      const r = await sendWebPush(sub, { title: 't', body: 'b' }, makeTokenDoc());
      expect(r.providerStatus).toBe('http_410');
    });
  });


  describe('Edge cases', () => {
    it('no tokenDoc for 410: not_configured, no DB call', async () => {
      mockSendNotification.mockRejectedValue(makeWebPushError(410, 'Gone'));
      const r = await sendWebPush(sub, { title: 't', body: 'b' });
      expect(r.status).toBe('not_configured');
      expect(r.providerStatus).toBe('http_410');
      expect(mockDeleteOne).not.toHaveBeenCalled();
    });

    it('no tokenDoc for 500: failed, no DB call', async () => {
      mockSendNotification.mockRejectedValue(makeWebPushError(500, 'Internal Server Error'));
      const r = await sendWebPush(sub, { title: 't', body: 'b' });
      expect(r.status).toBe('failed');
      expect(mockDeleteOne).not.toHaveBeenCalled();
    });

    it('doc without _id for 410: not_configured, no DB call', async () => {
      mockSendNotification.mockRejectedValue(makeWebPushError(410, 'Gone'));
      const doc = { ...makeTokenDoc(), _id: undefined };
      const r = await sendWebPush(sub, { title: 't', body: 'b' }, doc);
      expect(r.status).toBe('not_configured');
      expect(mockDeleteOne).not.toHaveBeenCalled();
    });
  });

  describe('Successful delivery', () => {
    it('returns sent, does not delete token', async () => {
      mockSendNotification.mockResolvedValue({ body: 'ok' });
      const r = await sendWebPush(sub, { title: 't', body: 'b' }, makeTokenDoc());
      expect(r.status).toBe('sent');
      expect(r.providerStatus).toBe('sent');
      expect(mockDeleteOne).not.toHaveBeenCalled();
    });
  });
});
