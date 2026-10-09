import mongoose from 'mongoose';

const communityReportSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    category: {
      type: String,
      enum: ['poor_lighting', 'harassment', 'suspicious_activity', 'unsafe_transport', 'road_issue', 'other'],
      required: true,
    },
    description: { type: String, required: true, trim: true, minlength: 5, maxlength: 1000 },
    location: {
      lat: { type: Number, default: null },
      lng: { type: Number, default: null },
      label: { type: String, trim: true, default: '' },
    },
    severity: { type: String, enum: ['low', 'medium', 'high'], default: 'medium' },
    status: { type: String, enum: ['PENDING', 'REVIEWED', 'RESOLVED'], default: 'PENDING', index: true },
  },
  { timestamps: true }
);

communityReportSchema.index({ category: 1, status: 1 });

export default mongoose.model('CommunityReport', communityReportSchema);
