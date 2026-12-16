import mongoose, { Schema } from 'mongoose';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const MONGODB_URI = process.env.MONGODB_URI!;

const AccountSchema = new Schema({
  code: { type: String, required: true, unique: true },
  name: { type: String, required: true },
  type: { type: String, required: true },
  category: { type: String, required: true },
  normalBalance: { type: String, required: true },
  status: { type: String, default: 'Active' },
  parentCode: { type: String },
}, { timestamps: true });

const Account = mongoose.models.Account || mongoose.model('Account', AccountSchema);

const accounts = [
  // 1000 — CAPITAL
  { code: '1000', name: 'Capital',                     type: 'Equity',    category: 'Capital',           normalBalance: 'credit' },
  { code: '1100', name: 'Partners Account - Badusha',  type: 'Equity',    category: 'Capital',           normalBalance: 'credit', parentCode: '1000' },
  { code: '1101', name: 'Partners Account - Nameer',   type: 'Equity',    category: 'Capital',           normalBalance: 'credit', parentCode: '1000' },
  { code: '1102', name: 'Partners Account - Afreed',   type: 'Equity',    category: 'Capital',           normalBalance: 'credit', parentCode: '1000' },

  // 2000 — FIXED ASSETS
  { code: '2000', name: 'Fixed Assets',                type: 'Asset',     category: 'Fixed Asset',       normalBalance: 'debit' },
  { code: '2100', name: 'Furnitures & Fittings',       type: 'Asset',     category: 'Fixed Asset',       normalBalance: 'debit', parentCode: '2000' },
  { code: '2200', name: 'Office Equipment',            type: 'Asset',     category: 'Fixed Asset',       normalBalance: 'debit', parentCode: '2000' },

  // 3000 — OTHER ASSETS
  { code: '3000', name: 'Other Assets',                type: 'Asset',     category: 'Current Asset',     normalBalance: 'debit' },
  { code: '3100', name: 'Stock',                       type: 'Asset',     category: 'Current Asset',     normalBalance: 'debit', parentCode: '3000' },
  { code: '3200', name: 'Deposits',                    type: 'Asset',     category: 'Current Asset',     normalBalance: 'debit', parentCode: '3000' },
  { code: '3300', name: 'Cash in Hand',                type: 'Asset',     category: 'Current Asset',     normalBalance: 'debit', parentCode: '3000' },
  { code: '3400', name: 'Bank',                        type: 'Asset',     category: 'Current Asset',     normalBalance: 'debit', parentCode: '3000' },

  // 4000 — CURRENT LIABILITIES
  { code: '4000', name: 'Current Liabilities',         type: 'Liability', category: 'Current Liability', normalBalance: 'credit' },
  { code: '4100', name: 'Trade Creditors',             type: 'Liability', category: 'Current Liability', normalBalance: 'credit', parentCode: '4000' },

  // 5000 — SALES
  { code: '5000', name: 'Sales',                       type: 'Income',    category: 'Revenue',           normalBalance: 'credit' },
  { code: '5100', name: 'Sales Income',                type: 'Income',    category: 'Revenue',           normalBalance: 'credit', parentCode: '5000' },

  // 6000 — SALES ADJUSTMENTS
  { code: '6000', name: 'Sales Adjustments',           type: 'Income',    category: 'Revenue',           normalBalance: 'debit' },
  { code: '6100', name: 'Sales Returns',               type: 'Income',    category: 'Revenue',           normalBalance: 'debit', parentCode: '6000' },
  { code: '6200', name: 'Discounts Given',             type: 'Income',    category: 'Revenue',           normalBalance: 'debit', parentCode: '6000' },

  // 7000 — COST OF GOODS SOLD
  { code: '7000', name: 'Cost of Goods Sold',          type: 'Expense',   category: 'COGS',              normalBalance: 'debit' },
  { code: '7100', name: 'Opening Stocks',              type: 'Expense',   category: 'COGS',              normalBalance: 'debit', parentCode: '7000' },
  { code: '7200', name: 'Closing Stock',               type: 'Expense',   category: 'COGS',              normalBalance: 'credit', parentCode: '7000' },

  // 8000 — EXPENSES
  { code: '8000', name: 'Operating Expenses',          type: 'Expense',   category: 'Expense',           normalBalance: 'debit' },
  { code: '8100', name: 'Salaries',                    type: 'Expense',   category: 'Expense',           normalBalance: 'debit', parentCode: '8000' },
  { code: '8200', name: 'Advertisement Expenses',      type: 'Expense',   category: 'Expense',           normalBalance: 'debit', parentCode: '8000' },
  { code: '8300', name: 'Refreshment Expenses',        type: 'Expense',   category: 'Expense',           normalBalance: 'debit', parentCode: '8000' },
  { code: '8400', name: 'Licence Fee',                 type: 'Expense',   category: 'Expense',           normalBalance: 'debit', parentCode: '8000' },
  { code: '8500', name: 'Bank Charges',                type: 'Expense',   category: 'Expense',           normalBalance: 'debit', parentCode: '8000' },
  { code: '8600', name: 'Office Stationery',           type: 'Expense',   category: 'Expense',           normalBalance: 'debit', parentCode: '8000' },
  { code: '8700', name: 'Packing Materials',           type: 'Expense',   category: 'Expense',           normalBalance: 'debit', parentCode: '8000' },
  { code: '8800', name: 'Telephone Bills',             type: 'Expense',   category: 'Expense',           normalBalance: 'debit', parentCode: '8000' },
  { code: '8900', name: 'Online Payment Charges',      type: 'Expense',   category: 'Expense',           normalBalance: 'debit', parentCode: '8000' },
  { code: '8910', name: 'Rental Charges',              type: 'Expense',   category: 'Expense',           normalBalance: 'debit', parentCode: '8000' },
  { code: '8920', name: 'Vehicle Expenses',            type: 'Expense',   category: 'Expense',           normalBalance: 'debit', parentCode: '8000' },
];

async function seed() {
  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB\n');

  let created = 0;
  let skipped = 0;

  for (const acc of accounts) {
    const exists = await Account.findOne({ code: acc.code });
    if (exists) { skipped++; continue; }
    await Account.create(acc);
    created++;
    console.log(`  ✓ ${acc.code}  ${acc.name}`);
  }

  console.log(`\nDone. Created: ${created}  |  Skipped (already exist): ${skipped}`);
  await mongoose.disconnect();
}

seed().catch((err) => { console.error(err); process.exit(1); });
