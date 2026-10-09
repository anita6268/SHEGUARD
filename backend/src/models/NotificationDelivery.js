import mongoose from 'mongoose';

const notificationDeliverySchema = new mongoose.Schema(
  {
    notification: { type: mongoose.Schema.Types.ObjectId, ref: 'Notification', required: true, index: true },
    channel: { type: String, enum: ['sms', 'email', 'push', 'voice'], required: true },
    recipient: { type: String }, // phone number for SMS, email for email, device token for push
        provider: { type: String }, // 'textbee', 'twilio', 'resend', 'sendgrid', 'fcm'
    status: {
      type: String,
      enum: ['queued', 'sent', 'delivered', 'failed', 'not_configured'],
      default: 'queued',
    },
    providerStatus: { type: String }, // raw provider response status if available
    providerMessageId: { type: String },
    error: { type: String },
    sentAt: { type: Date, default: null },
    deliveredAt: { type: Date, default: null },
  },
  { timestamps: true }
);

notificationDeliverySchema.index({ notification: 1, channel: 1 });

export default mongoose.model('NotificationDelivery', notificationDeliverySchema);