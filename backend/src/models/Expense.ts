import { model, Schema, Types } from 'mongoose';
import { SplitMethod } from '../types';

export interface ExpenseSplitDocument {
  memberId: Types.ObjectId;
  amount: number;
}

export interface ExpenseDocument {
  groupId: Types.ObjectId;
  title: string;
  amount: number;
  paidBy: Types.ObjectId;
  splits: ExpenseSplitDocument[];
  description?: string;
  splitMethod: SplitMethod;
  createdAt: Date;
  updatedAt: Date;
}

const splitSchema = new Schema<ExpenseSplitDocument>({
  memberId: { type: Schema.Types.ObjectId, required: true },
  amount: { type: Number, required: true, min: 0 },
}, { _id: false });

const expenseSchema = new Schema<ExpenseDocument>({
  groupId: { type: Schema.Types.ObjectId, ref: 'Group', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 120 },
  amount: { type: Number, required: true, min: 0.01, max: 100000000 },
  paidBy: { type: Schema.Types.ObjectId, required: true },
  splits: {
    type: [splitSchema],
    required: true,
    validate: [(splits: ExpenseSplitDocument[]) => splits.length >= 2 && splits.length <= 50, 'An expense must include at least two member shares.'],
  },
  description: { type: String, trim: true, maxlength: 500 },
  splitMethod: { type: String, enum: ['equal', 'custom'], required: true },
}, { timestamps: true });

export default model<ExpenseDocument>('Expense', expenseSchema);
