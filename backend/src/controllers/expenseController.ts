import { Request, Response } from 'express';
import { Types } from 'mongoose';
import Expense from '../models/Expense';
import Group from '../models/Group';
import { AppError, CreateExpenseInput } from '../types';

function fail(message: string, statusCode: number): AppError {
  return Object.assign(new Error(message), { statusCode });
}
function validId(id: string): boolean {
  return Types.ObjectId.isValid(id) && new Types.ObjectId(id).toString() === id;
}
function roundCents(value: number): number {
  return Math.round(value * 100);
}
function hasMoreThanTwoDecimals(value: number): boolean {
  return Math.abs(value * 100 - Math.round(value * 100)) > 1e-7;
}

export async function create(req: Request, res: Response): Promise<void> {
  const body = req.body as CreateExpenseInput;
  if (!body || !validId(body.groupId)) throw fail('A valid group is required.', 400);
  const amount = Number(body.amount);
  if (!Number.isFinite(amount) || amount <= 0 || amount > 100000000) throw fail('Expense amount must be greater than zero and at most ₹10 crore.', 400);
  if (hasMoreThanTwoDecimals(amount)) throw fail('Expense amount must have at most two decimal places.', 400);
  if (typeof body.title !== 'string' || !body.title.trim()) throw fail('Expense title is required.', 400);
  if (body.description !== undefined && typeof body.description !== 'string') throw fail('Description must be text.', 400);
  if (!['equal', 'custom'].includes(body.splitMethod)) throw fail('Split method must be equal or custom.', 400);

  const group = await Group.findOne({ _id: body.groupId, ownerId: authenticatedUserId(req) });
  if (!group) throw fail('Group not found.', 404);
  if (!validId(body.paidBy) || !group.members.some((member) => member._id.toString() === body.paidBy)) {
    throw fail('The selected payer must be a member of this group.', 400);
  }
  if (!Array.isArray(body.splits) || body.splits.length !== group.members.length) {
    throw fail('Include exactly one share for every group member.', 400);
  }
  const memberIds = new Set(group.members.map((member) => member._id.toString()));
  const splitIds = new Set<string>();
  const splits = body.splits.map((split) => {
    if (!split || !validId(split.memberId) || !memberIds.has(split.memberId) || splitIds.has(split.memberId)) {
      throw fail('Each group member must appear exactly once in the expense split.', 400);
    }
    const share = Number(split.amount);
    if (!Number.isFinite(share) || share < 0 || share > 100000000 || hasMoreThanTwoDecimals(share)) {
      throw fail('Every member share must be a valid non-negative INR amount.', 400);
    }
    splitIds.add(split.memberId);
    return { memberId: new Types.ObjectId(split.memberId), amount: Math.round(share * 100) / 100 };
  });
  if (roundCents(splits.reduce((sum, split) => sum + split.amount, 0)) !== roundCents(amount)) {
    throw fail('Member shares must add up exactly to the expense amount.', 400);
  }
  const expense = await Expense.create({
    groupId: new Types.ObjectId(body.groupId),
    title: body.title.trim(),
    amount: Math.round(amount * 100) / 100,
    paidBy: new Types.ObjectId(body.paidBy),
    splits,
    description: body.description?.trim(),
    splitMethod: body.splitMethod,
  });
  res.status(201).json(expense);
}

export async function list(req: Request, res: Response): Promise<void> {
  const ownerId = authenticatedUserId(req);
  const groupFilter: Record<string, unknown> = {};
  let ownedGroups = await Group.distinct('_id', { ownerId });
  if (typeof req.query.groupId === 'string') {
    if (!validId(req.query.groupId)) throw fail('Group ID is invalid.', 400);
    const group = await Group.exists({ _id: req.query.groupId, ownerId });
    if (!group) throw fail('Group not found.', 404);
    ownedGroups = [new Types.ObjectId(req.query.groupId)];
  }
  groupFilter.groupId = { $in: ownedGroups };
  const expenses = await Expense.find(groupFilter).sort({ createdAt: -1 });
  res.json(expenses);
}

export async function getById(req: Request, res: Response): Promise<void> {
  const expense = await Expense.findById(req.params.id);
  if (!expense || !await Group.exists({ _id: expense.groupId, ownerId: authenticatedUserId(req) })) {
    res.status(404).json({ message: 'Expense not found.' });
    return;
  }
  res.json(expense);
}

export async function remove(req: Request, res: Response): Promise<void> {
  const expense = await Expense.findById(req.params.id);
  if (!expense || !await Group.exists({ _id: expense.groupId, ownerId: authenticatedUserId(req) })) {
    res.status(404).json({ message: 'Expense not found.' });
    return;
  }
  await expense.deleteOne();
  res.status(204).send();
}

function authenticatedUserId(req: Request): string {
  if (!req.user) throw fail('Authentication is required.', 401);
  return req.user.id;
}
