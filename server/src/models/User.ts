import mongoose, { type InferSchemaType } from 'mongoose';
import { VALID_PRODI_TAGS } from '../lib/prodi.js';

const otpSchema = new mongoose.Schema(
  {
    codeHash: { type: String },
    expiresAt: { type: Date },
    lastSentAt: { type: Date },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
    },
    role: {
      type: String,
      required: true,
      enum: ['internal', 'external'],
    },
    npm: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      match: /^\d{10}$/,
    },
    prodi: {
      type: String,
      enum: VALID_PRODI_TAGS,
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    avatarPublicId: {
      type: String,
      default: '',
    },
    bio: {
      type: String,
      default: '',
      maxlength: 200,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    otp: {
      type: otpSchema,
      default: undefined,
    },
    savedPosts: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Post',
      },
    ],
    pinnedPost: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Post',
      default: null,
    },
  },
  { timestamps: true }
);

export type IUser = InferSchemaType<typeof userSchema>;

export const User = mongoose.model('User', userSchema);

