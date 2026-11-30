import 'dotenv/config';
import app from './app';
import { connectDatabase } from './config/database';

const port = Number(process.env.PORT) || 5000;
const server = app.listen(port, '0.0.0.0', () => {
  console.log(`SplitSmart API listening on port ${port}.`);
});

const mongoUri = process.env.MONGODB_URI;
if (!mongoUri) {
  console.error('MONGODB_URI is not configured. Set it in backend/.env to enable database-backed API requests.');
} else {
  void connectDatabase(mongoUri).catch((error: unknown) => {
    console.error('MongoDB connection failed. Check MONGODB_URI and Atlas network access.', error);
  });
}

function shutdown(signal: string): void {
  console.log(`${signal} received. Closing the server.`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
