import { createServer } from 'http';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { Server as SocketIOServer } from 'socket.io';
import { connectDB, PORT, CLIENT_URL, ALLOWED_ORIGINS, VAPID_PUBLIC_KEY } from './config/env.js';
import { initSocket } from './sockets/socketHandler.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import guardianRoutes from './routes/guardianRoutes.js';
import journeyRoutes from './routes/journeyRoutes.js';
import emergencyRoutes from './routes/emergencyRoutes.js';
import reportRoutes from './routes/reportRoutes.js';
import resourceRoutes from './routes/resourceRoutes.js';
import guardianDashboardRoutes from './routes/guardianDashboardRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import deviceRoutes from './routes/deviceRoutes.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';

const app = express();

// Trust proxy so IP addresses are captured correctly behind load balancers
app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({ origin: ALLOWED_ORIGINS, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  message: { message: 'Too many auth attempts, please try again later.' },
});

app.get('/api/health', (_req, res) =>
  res.json({
    status: 'ok',
    service: 'sheguard-backend',
    features: {
      textBeeSms: !!process.env.TEXTBEE_API_KEY && !!process.env.TEXTBEE_DEVICE_ID,
      twilioSms: !!process.env.TWILIO_ACCOUNT_SID && !!process.env.TWILIO_AUTH_TOKEN && !!process.env.TWILIO_FROM_NUMBER,
      twilioVoice: !!process.env.TWILIO_ACCOUNT_SID && !!process.env.TWILIO_AUTH_TOKEN && !!process.env.TWILIO_VOICE_TWIML_URL,
      resend: !!process.env.RESEND_API_KEY,
      fcm: !!process.env.FCM_SERVER_KEY || !!process.env.GOOGLE_APPLICATION_CREDENTIALS || !!process.env.FIREBASE_ADMIN_KEY,
      webPush: !!VAPID_PUBLIC_KEY,
      vapidPublicKey: VAPID_PUBLIC_KEY || null,
    },
  })
);

app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/guardians', guardianRoutes);
app.use('/api/journeys', journeyRoutes);
app.use('/api/emergency', emergencyRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/guardian-dashboard', guardianDashboardRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/devices', deviceRoutes);

app.use(notFound);
app.use(errorHandler);

const httpServer = createServer(app);
const io = new SocketIOServer(httpServer, {
    cors: { origin: ALLOWED_ORIGINS, methods: ['GET', 'POST'] },
});
initSocket(io);

await connectDB();

httpServer.listen(PORT, () => {
  console.log(`[server] SHEGUARD backend running on port ${PORT}`);
});

export { app, io };
