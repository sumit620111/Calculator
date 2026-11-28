import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User, { UserDocument } from '../models/User';
import { AppError } from '../types';

function fail(message: string, statusCode: number): AppError {
  return Object.assign(new Error(message), { statusCode });
}

function jwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw fail('Authentication is not configured. Set a JWT_SECRET of at least 32 characters in the backend environment.', 503);
  }
  return secret;
}

function responseFor(user: UserDocument, secret: string) {
  const token = jwt.sign(
    { email: user.email, name: user.name },
    secret,
    { subject: user._id.toString(), expiresIn: '7d' },
  );
  return {
    token,
    user: { id: user._id.toString(), name: user.name, email: user.email },
  };
}

function normalizeEmail(value: unknown): string {
  if (typeof value !== 'string') throw fail('Enter a valid email address.', 400);
  const email = value.trim().toLowerCase();
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw fail('Enter a valid email address.', 400);
  }
  return email;
}

export async function signup(req: Request, res: Response): Promise<void> {
  const secret = jwtSecret();
  const name = typeof req.body?.name === 'string' ? req.body.name.trim() : '';
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;
  if (name.length < 2 || name.length > 80) throw fail('Name must be between 2 and 80 characters.', 400);
  if (typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password, 'utf8') > 72) {
    throw fail('Password must be at least 8 characters and no more than 72 bytes.', 400);
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash });
  res.status(201).json(responseFor(user, secret));
}

export async function login(req: Request, res: Response): Promise<void> {
  const secret = jwtSecret();
  const email = normalizeEmail(req.body?.email);
  const password = req.body?.password;
  if (typeof password !== 'string' || !password) throw fail('Email or password is incorrect.', 401);
  const user = await User.findOne({ email }).select('+passwordHash');
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    throw fail('Email or password is incorrect.', 401);
  }
  res.json(responseFor(user, secret));
}

export async function currentUser(req: Request, res: Response): Promise<void> {
  if (!req.user) throw fail('Authentication is required.', 401);
  const user = await User.findById(req.user.id);
  if (!user) throw fail('Your account could not be found. Please sign in again.', 401);
  res.json({ id: user._id.toString(), name: user.name, email: user.email });
}
