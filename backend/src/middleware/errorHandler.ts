import { ErrorRequestHandler } from 'express';
import mongoose from 'mongoose';
import { AppError } from '../types';

export const errorHandler: ErrorRequestHandler = (error: AppError, _req, res, _next) => {
  if (error?.code === 11000) {
    res.status(409).json({ message: 'An account with this email already exists.' });
    return;
  }
  if (error instanceof SyntaxError && 'body' in error) {
    res.status(400).json({ message: 'Request body must contain valid JSON.' });
    return;
  }
  if (error.message === 'This origin is not allowed by the CORS policy.') {
    res.status(403).json({ message: error.message });
    return;
  }
  if (error instanceof mongoose.Error.ValidationError || error instanceof mongoose.Error.CastError) {
    res.status(400).json({ message: error.message });
    return;
  }
  const statusCode = error.statusCode || 500;
  if (statusCode >= 500) console.error(error);
  res.status(statusCode).json({
    message: statusCode >= 500 ? 'An unexpected server error occurred.' : error.message,
  });
};
