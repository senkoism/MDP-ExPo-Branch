import mongoose from 'mongoose';
import { env } from './env.js';

export async function connectDB(): Promise<void> {
  if (!env.mongoUri) {
    throw new Error('MONGODB_URI is not configured in environment variables.');
  }
  await mongoose.connect(env.mongoUri);
  console.log('Connected to MongoDB');
}

