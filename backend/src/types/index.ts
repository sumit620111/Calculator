export type SplitMethod = 'equal' | 'custom';
export type SettlementStatus = 'pending' | 'completed';

export interface MemberInput {
  name: string;
  email?: string;
}

export interface SplitInput {
  memberId: string;
  amount: number;
}

export interface CreateGroupInput {
  name: string;
  members: MemberInput[];
}

export interface CreateExpenseInput {
  groupId: string;
  title: string;
  amount: number;
  paidBy: string;
  splits: SplitInput[];
  description?: string;
  splitMethod: SplitMethod;
}

export interface CreateSettlementInput {
  groupId: string;
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  status?: SettlementStatus;
  note?: string;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
}

export interface AppError extends Error {
  statusCode?: number;
  code?: number;
}
