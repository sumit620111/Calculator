import { model, Schema, Types } from 'mongoose';
import { SettlementStatus } from '../types';

export interface SettlementDocument {
  groupId: Types.ObjectId;
  fromMemberId: Types.ObjectId;
  toMemberId: Types.ObjectId;
  amount: number;
  status: SettlementStatus;
  note?: string;
  createdAt: Date;
  updatedAt: Date;
  completedAt?: Date;
}

const settlementSchema = new Schema<SettlementDocument>({
  groupId: { type: Schema.Types.ObjectId, ref: 'Group', required: true, index: true },
  fromMemberId: { type: Schema.Types.ObjectId, required: true },
  toMemberId: { type: Schema.Types.ObjectId, required: true },
  amount: { type: Number, required: true, min: 0.01, max: 100000000 },
  status: { type: String, enum: ['pending', 'completed'], default: 'pending', required: true },
  note: { type: String, trim: true, maxlength: 300 },
  completedAt: { type: Date },
}, { timestamps: true });

export default model<SettlementDocument>('Settlement', settlementSchema);
