import { Request, Response } from 'express';
import { Types } from 'mongoose';
import Group from '../models/Group';
import { createGroup, deleteGroup } from '../services/groupService';
import { calculateGroupBalances } from '../services/balanceService';

export async function create(req: Request, res: Response): Promise<void> {
  const group = await createGroup(req.body, authenticatedUserId(req));
  res.status(201).json(group);
}

export async function list(req: Request, res: Response): Promise<void> {
  const groups = await Group.find({ ownerId: authenticatedUserId(req) }).sort({ createdAt: -1 });
  res.json(groups);
}

export async function getById(req: Request, res: Response): Promise<void> {
  const group = await Group.findOne({ _id: paramId(req), ownerId: authenticatedUserId(req) });
  if (!group) {
    res.status(404).json({ message: 'Group not found.' });
    return;
  }
  res.json(group);
}

export async function remove(req: Request, res: Response): Promise<void> {
  await deleteGroup(paramId(req), authenticatedUserId(req));
  res.status(204).send();
}

export async function balances(req: Request, res: Response): Promise<void> {
  res.json(await calculateGroupBalances(paramId(req), authenticatedUserId(req)));
}

export function validObjectId(id: string): boolean {
  return Types.ObjectId.isValid(id) && new Types.ObjectId(id).toString() === id;
}

function paramId(req: Request): string {
  const id = req.params.id;
  return Array.isArray(id) ? id[0] : id;
}

function authenticatedUserId(req: Request): string {
  if (!req.user) throw Object.assign(new Error('Authentication is required.'), { statusCode: 401 });
  return req.user.id;
}
