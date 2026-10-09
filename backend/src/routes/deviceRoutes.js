import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import { registerDeviceToken, unregisterDeviceToken, isWebPushConfigured } from '../services/notifications/push.service.js';
import DeviceToken from '../models/DeviceToken.js';
import asyncHandler from 'express-async-handler';

const router = express.Router();

/**
 * POST /api/devices/register
 * Register or refresh a push device token.
 * Body: { token: string, provider?: 'fcm' | 'webpush', userAgent?: string, subscription?: object }
 */
router.post('/register', protect, async (req, res, next) => {
  try {
    const { token, provider = 'fcm', userAgent = '', subscription = null } = req.body;
    if (!token) return res.status(400).json({ message: 'Token is required' });
    const result = await registerDeviceToken(
      req.user._id,
      token,
      provider,
      userAgent || req.get('User-Agent') || '',
      subscription
    );
    res.json(result);
  } catch (err) {
    next(err);
  }
});

/**
 * DELETE /api/devices/:token
 * Unregister (invalidate) a device token.
 */
router.delete('/:token', protect, async (req, res, next) => {
  try {
    const { token } = req.params;
    await unregisterDeviceToken(req.user._id, token);
    res.json({ message: 'Device token unregistered' });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/devices
 * List the authenticated user's registered device tokens.
 */
router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const tokens = await DeviceToken.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .select('token provider valid lastSeenAt createdAt')
      .lean();
    res.json(tokens);
  })
);

/**
 * GET /api/devices/status
 * Return push notification configuration and subscription status
 * for the authenticated user.
 */
router.get(
  '/status',
  protect,
  asyncHandler(async (req, res) => {
    const tokens = await DeviceToken.find({ user: req.user._id, valid: true })
      .select('token provider userAgent lastSeenAt createdAt')
      .lean();

    const webpushToken = tokens.find((t) => t.provider === 'webpush');

    res.json({
      vapidAvailable: isWebPushConfigured(),
      hasWebPushToken: !!webpushToken,
      webPushToken: webpushToken
        ? {
            token: webpushToken.token,
            userAgent: webpushToken.userAgent,
            lastSeenAt: webpushToken.lastSeenAt,
            createdAt: webpushToken.createdAt,
          }
        : null,
      deviceCount: tokens.length,
      deviceTokens: tokens,
    });
  })
);

export default router;
