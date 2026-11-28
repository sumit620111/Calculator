import { model, Schema, Types } from 'mongoose';

export interface GroupMember {
  _id: Types.ObjectId;
  name: string;
  email?: string;
}

export interface GroupDocument {
  ownerId: Types.ObjectId;
  name: string;
  members: GroupMember[];
  createdAt: Date;
  updatedAt: Date;
}

const memberSchema = new Schema<GroupMember>({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  email: { type: String, trim: true, lowercase: true, maxlength: 254 },
});

const groupSchema = new Schema<GroupDocument>({
  ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  name: { type: String, required: true, trim: true, maxlength: 80 },
  members: {
    type: [memberSchema],
    validate: [(members: GroupMember[]) => members.length >= 2 && members.length <= 50, 'A group must have between 2 and 50 members.'],
  },
}, { timestamps: true });

export default model<GroupDocument>('Group', groupSchema);
