import mongoose, { Schema, Document } from 'mongoose';

export interface IAccount extends Document {
  code: string;
  name: string;
  type: 'Asset' | 'Liability' | 'Equity' | 'Income' | 'Expense';
  category: string;
  normalBalance: 'debit' | 'credit';
  status: 'Active' | 'Inactive';
  parentCode?: string;
  description?: string;
  createdAt: Date;
}

const AccountSchema = new Schema<IAccount>(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      required: true,
      enum: ['Asset', 'Liability', 'Equity', 'Income', 'Expense'],
    },
    category: { type: String, required: true },
    normalBalance: { type: String, required: true, enum: ['debit', 'credit'] },
    status: { type: String, default: 'Active', enum: ['Active', 'Inactive'] },
    parentCode: { type: String },
    description: { type: String },
  },
  { timestamps: true }
);

export default mongoose.models.Account || mongoose.model<IAccount>('Account', AccountSchema);
