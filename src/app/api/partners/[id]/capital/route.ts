import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Partner from '@/models/Partner';
import JournalEntry from '@/models/JournalEntry';

async function nextJERef(): Promise<string> {
  const last = await JournalEntry.findOne().sort({ createdAt: -1 });
  if (!last) return 'JE-000001';
  const num = parseInt(last.reference.replace('JE-', '')) + 1;
  return `JE-${String(num).padStart(6, '0')}`;
}

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const { amount, date, paidFrom = '3400', paidFromName = 'Bank' } = await req.json();

    if (!amount || amount <= 0) return NextResponse.json({ error: 'Invalid amount' }, { status: 400 });

    const partner = await Partner.findById(id);
    if (!partner) return NextResponse.json({ error: 'Partner not found' }, { status: 404 });

    partner.capital += amount;
    await partner.save();

    const reference = await nextJERef();
    await JournalEntry.create({
      reference,
      date: new Date(date || Date.now()),
      narration: `Capital injection — ${partner.name}`,
      lines: [
        { accountCode: paidFrom, accountName: paidFromName, description: `Capital from ${partner.name}`, debit: amount, credit: 0 },
        { accountCode: partner.accountCode, accountName: `Partners Account - ${partner.name}`, description: 'Capital injection', debit: 0, credit: amount },
      ],
      source: 'manual',
      totalDebit: amount, totalCredit: amount, isBalanced: true,
    });

    return NextResponse.json({ partner, reference });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
