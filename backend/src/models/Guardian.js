import mongoose from 'mongoose';

const guardianSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    relationship: { type: String, trim: true, default: 'Contact' },
    phone: { type: String, trim: true, default: '' },
    email: { type: String, trim: true, lowercase: true, default: '' },
    priority: { type: Number, default: 1, min: 1, max: 5 },
    isPrimary: { type: Boolean, default: false },
    active: { type: Boolean, default: true },
    linkedUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  },
  { timestamps: true }
);

guardianSchema.index({ owner: 1, isPrimary: 1 });

export default mongoose.model('Guardian', guardianSchema);
