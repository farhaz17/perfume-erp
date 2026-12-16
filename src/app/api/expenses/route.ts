import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Expense from '@/models/Expense';
import JournalEntry from '@/models/JournalEntry';

async function nextJERef(): Promise<string> {
  const last = await JournalEntry.findOne().sort({ createdAt: -1 });
  if (!last) return 'JE-000001';
  const num = parseInt(last.reference.replace('JE-', '')) + 1;
  return `JE-${String(num).padStart(6, '0')}`;
}

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category') || '';
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    const query: Record<string, unknown> = {};
    if (search) {
      query.$or = [
        { description: { $regex: search, $options: 'i' } },
        { accountName: { $regex: search, $options: 'i' } },
      ];
    }
    if (category && category !== 'All') query.category = category;
    if (from || to) {
      query.date = {};
      if (from) (query.date as Record<string, unknown>).$gte = new Date(from);
      if (to) (query.date as Record<string, unknown>).$lte = new Date(to + 'T23:59:59');
    }

    const expenses = await Expense.find(query).sort({ date: -1, createdAt: -1 });
    const total = expenses.reduce((s, e) => s + e.amount, 0);

    return NextResponse.json({ expenses, total });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { date, description, accountCode, accountName, category, amount, paidFrom, paidFromName } = body;

    // Auto-create journal entry: DR expense account, CR bank/cash
    const reference = await nextJERef();
    const je = await JournalEntry.create({
      reference,
      date: new Date(date),
      narration: description,
      lines: [
        { accountCode, accountName, description, debit: amount, credit: 0 },
        { accountCode: paidFrom, accountName: paidFromName, description, debit: 0, credit: amount },
      ],
      source: 'expense',
      totalDebit: amount,
      totalCredit: amount,
      isBalanced: true,
    });

    const expense = await Expense.create({
      date: new Date(date),
      description,
      accountCode,
      accountName,
      category,
      amount,
      paidFrom,
      journalEntryRef: reference,
    });

    return NextResponse.json({ expense, journalEntry: je }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
