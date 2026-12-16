import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import JournalEntry from '@/models/JournalEntry';

async function nextReference(): Promise<string> {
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
    const source = searchParams.get('source') || '';
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = 20;

    const query: Record<string, unknown> = {};
    if (search) {
      query.$or = [
        { reference: { $regex: search, $options: 'i' } },
        { narration: { $regex: search, $options: 'i' } },
      ];
    }
    if (source) query.source = source;
    if (from || to) {
      query.date = {};
      if (from) (query.date as Record<string, unknown>).$gte = new Date(from);
      if (to) (query.date as Record<string, unknown>).$lte = new Date(to);
    }

    const total = await JournalEntry.countDocuments(query);
    const entries = await JournalEntry.find(query)
      .sort({ date: -1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit);

    return NextResponse.json({ entries, total, page, pages: Math.ceil(total / limit) });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();

    const totalDebit = body.lines.reduce((s: number, l: { debit: number }) => s + (l.debit || 0), 0);
    const totalCredit = body.lines.reduce((s: number, l: { credit: number }) => s + (l.credit || 0), 0);

    if (Math.abs(totalDebit - totalCredit) > 0.01) {
      return NextResponse.json({ error: 'Journal entry is not balanced — debits must equal credits' }, { status: 400 });
    }
    if (body.lines.length < 2) {
      return NextResponse.json({ error: 'Minimum 2 lines required' }, { status: 400 });
    }

    const reference = await nextReference();
    const entry = await JournalEntry.create({ ...body, reference, totalDebit, totalCredit, isBalanced: true });
    return NextResponse.json({ entry }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
