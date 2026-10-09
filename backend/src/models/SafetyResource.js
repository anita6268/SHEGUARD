import mongoose from 'mongoose';

const safetyResourceSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['police', 'ambulance', 'women_helpline', 'hospital', 'local_emergency'],
      required: true,
    },
    phone: { type: String, trim: true, default: '' },
    description: { type: String, trim: true, default: '' },
    isDefault: { type: Boolean, default: false },
    region: { type: String, trim: true, default: 'general' },
    website: { type: String, trim: true, default: '' },
    active: { type: Boolean, default: true, index: true },
    lastVerified: { type: Date, default: null },
  },
  { timestamps: true }
);

export default mongoose.model('SafetyResource', safetyResourceSchema);
