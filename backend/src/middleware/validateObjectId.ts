import { NextFunction, Request, Response } from 'express';
import { Types } from 'mongoose';

export function validateObjectId(req: Request, res: Response, next: NextFunction): void {
  const id = req.params.id;
  if (typeof id !== 'string' || !Types.ObjectId.isValid(id) || new Types.ObjectId(id).toString() !== id) {
    res.status(400).json({ message: 'The supplied ID is not a valid MongoDB ObjectId.' });
    return;
  }
  next();
}
