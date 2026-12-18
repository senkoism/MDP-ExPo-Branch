import mongoose, { type InferSchemaType } from 'mongoose';

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    npm: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: /^\d{10}$/,
    },
  },
  { timestamps: true }
);

export type IStudent = InferSchemaType<typeof studentSchema>;

export const Student = mongoose.model('Student', studentSchema);

