import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    phone: { type: String, trim: true, default: '' },
    password: { type: String, required: true, minlength: 6, select: false },
    avatar: { type: String, default: '' },
    isGuardianFor: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
    emergencyContacts: [
      {
        name: String,
        phone: String,
        relation: String,
      },
    ],
    theme: { type: String, enum: ['light', 'dark'], default: 'light' },
    notificationPrefs: {
      sms: { type: Boolean, default: true },
      email: { type: Boolean, default: true },
      push: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
