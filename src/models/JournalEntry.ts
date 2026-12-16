import mongoose, { Schema, Document } from 'mongoose';

export interface IJournalLine {
  accountCode: string;
  accountName: string;
  description: string;
  debit: number;
  credit: number;
}

export interface IJournalEntry extends Document {
  reference: string;
  date: Date;
  narration: string;
  lines: IJournalLine[];
  source: 'manual' | 'shopify_order' | 'shopify_refund' | 'expense';
  shopifyOrderId?: string;
  totalDebit: number;
  totalCredit: number;
  isBalanced: boolean;
  createdAt: Date;
}

const JournalLineSchema = new Schema<IJournalLine>({
  accountCode: { type: String, required: true },
  accountName: { type: String, required: true },
  description: { type: String, default: '' },
  debit: { type: Number, default: 0 },
  credit: { type: Number, default: 0 },
});

const JournalEntrySchema = new Schema<IJournalEntry>(
  {
    reference: { type: String, required: true, unique: true },
    date: { type: Date, required: true },
    narration: { type: String, required: true },
    lines: [JournalLineSchema],
    source: {
      type: String,
      default: 'manual',
      enum: ['manual', 'shopify_order', 'shopify_refund', 'expense'],
    },
    shopifyOrderId: { type: String },
    totalDebit: { type: Number, default: 0 },
    totalCredit: { type: Number, default: 0 },
    isBalanced: { type: Boolean, default: false },
  },
  { timestamps: true }
);

JournalEntrySchema.pre('save', function (next) {
  this.totalDebit = this.lines.reduce((sum, l) => sum + l.debit, 0);
  this.totalCredit = this.lines.reduce((sum, l) => sum + l.credit, 0);
  this.isBalanced = Math.abs(this.totalDebit - this.totalCredit) < 0.01;
  next();
});

export default mongoose.models.JournalEntry ||
  mongoose.model<IJournalEntry>('JournalEntry', JournalEntrySchema);
