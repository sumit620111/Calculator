import cors from 'cors';
import express from 'express';
import mongoose from 'mongoose';
import path from 'node:path';
import expenseRoutes from './routes/expenseRoutes';
import groupRoutes from './routes/groupRoutes';
import settlementRoutes from './routes/settlementRoutes';
import { errorHandler } from './middleware/errorHandler';
import authRoutes from './routes/authRoutes';

const app = express();
const frontendDistPath = path.resolve(__dirname, '../../frontend/dist');
const configuredOrigins = [
  process.env.FRONTEND_URL || 'http://localhost:5173',
  ...(process.env.CORS_ORIGINS || '').split(',').map((origin) => origin.trim()).filter(Boolean),
];

app.disable('x-powered-by');
app.use(cors({
  origin(origin, callback) {
    if (!origin || configuredOrigins.includes(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error('This origin is not allowed by the CORS policy.'));
  },
}));
app.use(express.json({ limit: '100kb' }));

app.get('/health', (_req, res) => {
  res.json({
    status: 'success',
    message: 'Calculator backend is running',
  });
});
app.get('/api/health', (_req, res) => {
  const connected = mongoose.connection.readyState === 1;
  res.status(connected ? 200 : 503).json({
    status: connected ? 'ok' : 'database-unavailable',
    database: connected ? 'connected' : 'disconnected',
  });
});
app.use('/api', (_req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    res.status(503).json({ message: 'Database is unavailable. Check the MongoDB Atlas connection and try again.' });
    return;
  }
  next();
});
app.use('/api/auth', authRoutes);
app.use('/api/groups', groupRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/settlements', settlementRoutes);
app.use('/api', (_req, res) => res.status(404).json({ message: 'API route not found.' }));
app.get('/', (_req, res) => {
  const frontendUrl = process.env.FRONTEND_URL;
  if (!frontendUrl) {
    res.status(500).json({ message: 'Frontend URL is not configured.' });
    return;
  }
  res.redirect(302, frontendUrl);
});
app.use(express.static(frontendDistPath, { index: false }));
app.get('*', (_req, res, next) => {
  res.sendFile(path.join(frontendDistPath, 'index.html'), (error) => {
    if (error) next(error);
  });
});
app.use(errorHandler);

export default app;
