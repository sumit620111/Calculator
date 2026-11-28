import { Request, Response } from 'express';
import { Types } from 'mongoose';
import Group from '../models/Group';
import Settlement from '../models/Settlement';
import { AppError, CreateSettlementInput } from '../types';

function fail(message: string, statusCode: number): AppError {
  return Object.assign(new Error(message), { statusCode });
}
function validId(id: string): boolean {
  return Types.ObjectId.isValid(id) && new Types.ObjectId(id).toString() === id;
}
function hasMoreThanTwoDecimals(value: number): boolean {
  return Math.abs(value * 100 - Math.round(value * 100)) > 1e-7;
}

export async function create(req: Request, res: Response): Promise<void> {
  const body = req.body as CreateSettlementInput;
  if (!body || !validId(body.groupId)) throw fail('A valid group is required.', 400);
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000 || hasMoreThanTwoDecimals(amount)) {
    throw fail('Settlement amount must be a positive INR amount with at most two decimal places.', 400);
  }
  if (!validId(body.fromMemberId) || !validId(body.toMemberId) || body.fromMemberId === body.toMemberId) {
    throw fail('Choose two different valid group members.', 400);
  }
  if (body.status !== undefined && !['pending', 'completed'].includes(body.status)) throw fail('Status must be pending or completed.', 400);
  if (body.note !== undefined && typeof body.note !== 'string') throw fail('Note must be text.', 400);
  const group = await Group.findOne({ _id: body.groupId, ownerId: authenticatedUserId(req) });
  if (!group) throw fail('Group not found.', 404);
  const members = new Set(group.members.map((member) => member._id.toString()));
  if (!members.has(body.fromMemberId) || !members.has(body.toMemberId)) throw fail('Both settlement members must belong to this group.', 400);
  const settlement = await Settlement.create({
    groupId: new Types.ObjectId(body.groupId),
    fromMemberId: new Types.ObjectId(body.fromMemberId),
    toMemberId: new Types.ObjectId(body.toMemberId),
    amount: Math.round(amount * 100) / 100,
    status: body.status || 'pending',
    note: body.note?.trim(),
    ...(body.status === 'completed' ? { completedAt: new Date() } : {}),
  });
  res.status(201).json(settlement);
}

export async function list(req: Request, res: Response): Promise<void> {
  const groups = await Group.distinct('_id', { ownerId: authenticatedUserId(req) });
  const settlements = await Settlement.find({ groupId: { $in: groups } }).sort({ createdAt: -1 });
  res.json(settlements);
}

export async function update(req: Request, res: Response): Promise<void> {
  const { status, note } = req.body as { status?: string; note?: string };
  if (status !== undefined && status !== 'pending' && status !== 'completed') throw fail('Status must be pending or completed.', 400);
  if (note !== undefined && typeof note !== 'string') throw fail('Note must be text.', 400);
  const update: Record<string, unknown> = {};
  if (status) {
    update.status = status;
    if (status === 'completed') update.completedAt = new Date();
    if (status === 'pending') update.completedAt = null;
  }
  if (note !== undefined) update.note = note.trim();
  if (!Object.keys(update).length) throw fail('Provide a settlement status or note to update.', 400);
  const settlement = await Settlement.findById(req.params.id);
  if (!settlement || !await Group.exists({ _id: settlement.groupId, ownerId: authenticatedUserId(req) })) {
    res.status(404).json({ message: 'Settlement not found.' });
    return;
  }
  Object.assign(settlement, update);
  await settlement.save();
  res.json(settlement);
}

function authenticatedUserId(req: Request): string {
  if (!req.user) throw fail('Authentication is required.', 401);
  return req.user.id;
}
