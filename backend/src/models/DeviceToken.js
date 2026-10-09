import mongoose from 'mongoose';

const deviceTokenSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    token: { type: String, required: true, unique: true },
    provider: { type: String, enum: ['fcm', 'webpush'], default: 'fcm' },
    userAgent: { type: String, default: '' },
    lastSeenAt: { type: Date, default: Date.now },
    valid: { type: Boolean, default: true },
    subscription: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  { timestamps: true }
);

deviceTokenSchema.index({ user: 1, valid: 1 });

export default mongoose.model('DeviceToken', deviceTokenSchema);