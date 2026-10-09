import express from 'express';
import { protect } from '../middleware/authMiddleware.js';
import {
  listNotifications,
  getNotificationById,
  markNotificationRead,
  markAllRead,
  sendTestPush,
  handleTwilioWebhook,
  handleResendWebhook,
} from '../controllers/notificationController.js';

const router = express.Router();

// Authenticated user notification endpoints
router.get('/', protect, listNotifications);
router.get('/:id', protect, getNotificationById);
router.patch('/:id/read', protect, markNotificationRead);
router.patch('/read/all', protect, markAllRead);
router.post('/test-push', protect, sendTestPush);

// Public webhook endpoints (signature-based auth, no session)
router.post('/webhook/twilio', express.urlencoded({ extended: true }), handleTwilioWebhook);
router.post('/webhook/resend', express.json(), handleResendWebhook);

export default router;
