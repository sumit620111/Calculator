export interface Member {
  _id: string;
  name: string;
  email?: string;
}

export interface Group {
  _id: string;
  name: string;
  members: Member[];
  createdAt: string;
  updatedAt: string;
}

export interface ExpenseSplit {
  memberId: string;
  amount: number;
}

export interface Expense {
  _id: string;
  groupId: string;
  title: string;
  amount: number;
  paidBy: string;
  splits: ExpenseSplit[];
  description?: string;
  splitMethod: 'equal' | 'custom';
  createdAt: string;
}

export interface MemberBalance {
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

export interface GroupBalances {
  groupId: string;
  members: MemberBalance[];
  suggestions: TransferSuggestion[];
}

export interface Settlement {
  _id: string;
  groupId: string;
  fromMemberId: string;
  toMemberId: string;
  amount: number;
  status: 'pending' | 'completed';
  note?: string;
  createdAt: string;
  completedAt?: string;
}
