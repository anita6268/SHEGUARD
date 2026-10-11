import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config();

export const MONGODB_URI =
  process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/sheguard';

export const PORT = process.env.PORT || 5000;
export const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
export const ALLOWED_ORIGINS = CLIENT_URL.includes(',')
  ? CLIENT_URL.split(',').map((u) => u.trim())
  : [CLIENT_URL];
export const JWT_SECRET = process.env.JWT_SECRET || 'dev_secret_change_me';
export const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

// SMS (TextBee — primary provider, with Twilio as fallback)
export const TEXTBEE_API_KEY = process.env.TEXTBEE_API_KEY || '';
export const TEXTBEE_DEVICE_ID = process.env.TEXTBEE_DEVICE_ID || '';
export const TEXTBEE_BASE_URL = process.env.TEXTBEE_BASE_URL || 'https://api.textbee.dev/api/v1';

// SMS (Twilio — fallback provider)
export const TWILIO_ACCOUNT_SID = process.env.TWILIO_ACCOUNT_SID || '';
export const TWILIO_AUTH_TOKEN = process.env.TWILIO_AUTH_TOKEN || '';
export const TWILIO_FROM_NUMBER = process.env.TWILIO_FROM_NUMBER || '';

// Email (Resend)
export const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
export const EMAIL_FROM_ADDRESS =
  process.env.EMAIL_FROM_ADDRESS || 'alerts@sheguard.app';

// Push (FCM)
export const FCM_SERVER_KEY = process.env.FCM_SERVER_KEY || '';
export const GOOGLE_APPLICATION_CREDENTIALS =
  process.env.GOOGLE_APPLICATION_CREDENTIALS || '';
export const FIREBASE_ADMIN_KEY = process.env.FIREBASE_ADMIN_KEY || '';

// Web Push (VAPID) — used for push subscription on the frontend and delivery on the backend
export const VAPID_PUBLIC_KEY = process.env.VAPID_PUBLIC_KEY || '';
export const VAPID_PRIVATE_KEY = process.env.VAPID_PRIVATE_KEY || '';
export const VAPID_SUBJECT = process.env.VAPID_SUBJECT || 'mailto:alerts@sheguard.app';

// Escalation: how long (in minutes) an ATTENTION_NEEDED journey may remain
// unattended before auto-escalating to EMERGENCY (SOS).
export const ESCALATION_TIMEOUT_MIN = parseInt(process.env.ESCALATION_TIMEOUT_MIN) || 10;
export const GRACE_PERIOD_MIN = parseInt(process.env.GRACE_PERIOD_MIN) || 5;

export async function connectDB() {
  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(MONGODB_URI);
    console.log('[db] MongoDB connected');
  } catch (err) {
    console.error('[db] MongoDB connection error:', err.message);
    process.exit(1);
  }
}
