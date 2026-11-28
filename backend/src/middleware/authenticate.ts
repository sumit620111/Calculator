import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { AppError } from '../types';

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw Object.assign(
      new Error('Authentication is not configured. Set a JWT_SECRET of at least 32 characters in the backend environment.'),
      { statusCode: 503 },
    ) as AppError;
  }
  return secret;
}

export function authenticate(req: Request, res: Response, next: NextFunction): void {
  const authorization = req.headers.authorization;
  if (!authorization?.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Sign in to continue.' });
    return;
  }
  const secret = jwtSecret();
  try {
    const payload = jwt.verify(authorization.slice(7), secret);
    if (typeof payload === 'string' || !payload.sub) {
      res.status(401).json({ message: 'Your session is invalid. Please sign in again.' });
      return;
    }
    req.user = {
      id: payload.sub,
      email: typeof payload.email === 'string' ? payload.email : '',
      name: typeof payload.name === 'string' ? payload.name : '',
    };
    next();
  } catch {
    res.status(401).json({ message: 'Your session has expired or is invalid. Please sign in again.' });
  }
}
