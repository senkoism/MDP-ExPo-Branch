import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { env } from './config/env.js';

async function start(): Promise<void> {
  if (env.mongoUri) {
    await connectDB();
  } else {
    console.warn('MONGODB_URI is empty; starting server without a database connection.');
  }

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`MDP-ExPo server listening on http://localhost:${env.port}`);
  });
}

start().catch((err: unknown) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

