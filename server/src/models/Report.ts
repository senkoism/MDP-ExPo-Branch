import mongoose, { type InferSchemaType } from 'mongoose';

export const REPORT_REASONS = [
  'spam',
  'inappropriate',
  'harassment',
  'plagiarism',
  'malicious_link',
  'other',
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number];

const reportSchema = new mongoose.Schema(
  {
    post: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
      required: true,
    },
    reporter: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    reason: {
      type: String,
      required: true,
      enum: REPORT_REASONS,
    },
    details: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    status: {
      type: String,
      required: true,
      enum: ['pending', 'reviewed'],
      default: 'pending',
    },
  },
  { timestamps: true }
);

reportSchema.index({ post: 1, reporter: 1 }, { unique: true });

export type IReport = InferSchemaType<typeof reportSchema>;

export const Report = mongoose.model('Report', reportSchema);

