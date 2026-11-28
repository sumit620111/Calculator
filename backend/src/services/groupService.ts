import { Types } from 'mongoose';
import Expense from '../models/Expense';
import Group, { GroupDocument } from '../models/Group';
import Settlement from '../models/Settlement';
import { CreateGroupInput, AppError } from '../types';

function fail(message: string, statusCode: number): AppError {
  return Object.assign(new Error(message), { statusCode });
}

export async function createGroup(input: CreateGroupInput, ownerId: string): Promise<GroupDocument> {
  if (typeof input.name !== 'string' || !input.name.trim()) throw fail('Group name is required.', 400);
  if (!Array.isArray(input.members) || input.members.length < 2 || input.members.length > 50) {
    throw fail('Add between 2 and 50 members to a group.', 400);
  }
  const members = input.members.map((member) => {
    if (!member || typeof member.name !== 'string' || !member.name.trim()) throw fail('Every member must have a name.', 400);
    if (member.email !== undefined && typeof member.email !== 'string') throw fail('Member email addresses must be text.', 400);
    if (member.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(member.email)) throw fail(`"${member.email}" is not a valid email address.`, 400);
    return { name: member.name.trim(), ...(member.email?.trim() ? { email: member.email.trim().toLowerCase() } : {}) };
  });
  return Group.create({ ownerId: new Types.ObjectId(ownerId), name: input.name.trim(), members });
}

export async function deleteGroup(id: string, ownerId: string): Promise<void> {
  const group = await Group.findOne({ _id: id, ownerId });
  if (!group) throw fail('Group not found.', 404);
  await Promise.all([
    Expense.deleteMany({ groupId: new Types.ObjectId(id) }),
    Settlement.deleteMany({ groupId: new Types.ObjectId(id) }),
  ]);
  await group.deleteOne();
}
