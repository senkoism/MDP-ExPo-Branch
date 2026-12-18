import mongoose, { type InferSchemaType } from 'mongoose';

const postMediaSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    resourceType: {
      type: String,
      required: true,
      enum: ['image', 'video', 'raw'],
    },
    width: { type: Number },
    height: { type: Number },
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    author: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      required: true,
      enum: ['app', 'photo', 'video', 'paper'],
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    manualProdiTags: {
      type: [String],
      default: [],
    },
    media: {
      type: [postMediaSchema],
      default: [],
    },
    links: {
      type: [String],
      default: [],
    },
    collaborators: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    likes: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
      },
    ],
    shareCount: {
      type: Number,
      default: 0,
    },
    commentCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

postSchema.index({ createdAt: -1 });
postSchema.index({ collaborators: 1 });

export type IPost = InferSchemaType<typeof postSchema>;
export type IPostMedia = InferSchemaType<typeof postMediaSchema>;

export const Post = mongoose.model('Post', postSchema);

