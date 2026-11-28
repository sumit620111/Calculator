import { Types } from 'mongoose';
import Expense from '../models/Expense';
import Group from '../models/Group';
import Settlement from '../models/Settlement';
import { AppError } from '../types';

export interface BalanceMember {
  memberId: string;
  name: string;
  totalPaid: number;
  totalOwed: number;
  netBalance: number;
}

export interface TransferSuggestion {
  fromMemberId: string;
  from: string;
  toMemberId: string;
  to: string;
  amount: number;
}

export interface GroupBalanceResult {
  groupId: string;
  members: BalanceMember[];
  suggestions: TransferSuggestion[];
}

interface BalanceMemberInput {
  memberId: string;
  name: string;
}

interface ExpenseBalanceInput {
  paidBy: string;
  amount: number;
  splits: { memberId: string; amount: number }[];
}

interface SettlementBalanceInput {
  fromMemberId: string;
  toMemberId: string;
  amount: number;
}

const toCents = (amount: number) => Math.round(amount * 100);
const fromCents = (amount: number) => amount / 100;
function fail(message: string, statusCode: number): AppError {
  return Object.assign(new Error(message), { statusCode });
}

export function computeBalances(
  memberInputs: BalanceMemberInput[],
  expenses: ExpenseBalanceInput[],
  settlements: SettlementBalanceInput[],
): Pick<GroupBalanceResult, 'members' | 'suggestions'> {
  const byId = new Map(memberInputs.map((member) => [member.memberId, {
    memberId: member.memberId,
    name: member.name,
    paid: 0,
    owed: 0,
    net: 0,
  }]));

  for (const expense of expenses) {
    const payer = byId.get(expense.paidBy);
    if (!payer) continue;
    payer.paid += toCents(expense.amount);
    for (const split of expense.splits) {
      const member = byId.get(split.memberId);
      if (member) member.owed += toCents(split.amount);
    }
  }
  for (const settlement of settlements) {
    const sender = byId.get(settlement.fromMemberId);
    const recipient = byId.get(settlement.toMemberId);
    const cents = toCents(settlement.amount);
    if (sender) sender.net += cents;
    if (recipient) recipient.net -= cents;
  }
  for (const member of byId.values()) member.net += member.paid - member.owed;

  const members: BalanceMember[] = [...byId.values()].map((member) => ({
    memberId: member.memberId,
    name: member.name,
    totalPaid: fromCents(member.paid),
    totalOwed: fromCents(member.owed),
    netBalance: fromCents(member.net),
  }));
  const debtors = members.filter((member) => member.netBalance < 0)
    .map((member) => ({ ...member, remaining: toCents(-member.netBalance) }));
  const creditors = members.filter((member) => member.netBalance > 0)
    .map((member) => ({ ...member, remaining: toCents(member.netBalance) }));
  const suggestions: TransferSuggestion[] = [];

  let debtorIndex = 0;
  let creditorIndex = 0;
  while (debtorIndex < debtors.length && creditorIndex < creditors.length) {
    const debtor = debtors[debtorIndex];
    const creditor = creditors[creditorIndex];
    const amount = Math.min(debtor.remaining, creditor.remaining);
    if (amount > 0) suggestions.push({
      fromMemberId: debtor.memberId,
      from: debtor.name,
      toMemberId: creditor.memberId,
      to: creditor.name,
      amount: fromCents(amount),
    });
    debtor.remaining -= amount;
    creditor.remaining -= amount;
    if (debtor.remaining === 0) debtorIndex += 1;
    if (creditor.remaining === 0) creditorIndex += 1;
  }
  return { members, suggestions };
}

export async function calculateGroupBalances(groupId: string, ownerId: string): Promise<GroupBalanceResult> {
  const group = await Group.findOne({ _id: groupId, ownerId });
  if (!group) throw fail('Group not found.', 404);
  const [expenses, settlements] = await Promise.all([
    Expense.find({ groupId: new Types.ObjectId(groupId) }).lean(),
    Settlement.find({ groupId: new Types.ObjectId(groupId), status: 'completed' }).lean(),
  ]);
  const result = computeBalances(
    group.members.map((member) => ({ memberId: member._id.toString(), name: member.name })),
    expenses.map((expense) => ({
      paidBy: expense.paidBy.toString(),
      amount: expense.amount,
      splits: expense.splits.map((split) => ({ memberId: split.memberId.toString(), amount: split.amount })),
    })),
    settlements.map((settlement) => ({
      fromMemberId: settlement.fromMemberId.toString(),
      toMemberId: settlement.toMemberId.toString(),
      amount: settlement.amount,
    })),
  );
  return { groupId, ...result };
}
