import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createApp } = require('../backend/src/app');
const { connectDB } = require('../backend/src/db/mongoose');

const app = createApp();
let dbReady;

export default async function handler(req, res) {
  dbReady ||= connectDB().catch((error) => {
    console.error('MongoDB connection failed', error);
  });

  await dbReady;
  return app(req, res);
}
