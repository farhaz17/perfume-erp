import mongoose, { Schema, Document } from 'mongoose';

export interface IExpense extends Document {
  date: Date;
  description: string;
  accountCode: string;
  accountName: string;
  category: string;
  amount: number;
  paidFrom: string;
  journalEntryRef?: string;
  createdAt: Date;
}

const ExpenseSchema = new Schema<IExpense>(
  {
    date: { type: Date, required: true },
    description: { type: String, required: true },
    accountCode: { type: String, required: true },
    accountName: { type: String, required: true },
    category: { type: String, required: true },
    amount: { type: Number, required: true },
    paidFrom: { type: String, required: true, default: '1200' },
    journalEntryRef: { type: String },
  },
  { timestamps: true }
);

export default mongoose.models.Expense || mongoose.model<IExpense>('Expense', ExpenseSchema);
