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

export async function GET() {
  try {
    await connectDB();
    const partners = await Partner.find().sort({ createdAt: 1 });
    const totalCapital = partners.reduce((s, p) => s + p.capital, 0);
    const totalDrawings = partners.reduce((s, p) => s + p.drawings, 0);
    return NextResponse.json({ partners, totalCapital, totalDrawings });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    await connectDB();
    const body = await req.json();
    const { name, accountCode, sharePercent, initialCapital } = body;

    const partner = await Partner.create({
      name, accountCode, sharePercent,
      capital: initialCapital || 0,
      drawings: 0,
    });

    // If initial capital provided, create journal entry
    if (initialCapital && initialCapital > 0) {
      const reference = await nextJERef();
      await JournalEntry.create({
        reference,
        date: new Date(),
        narration: `Initial capital injection — ${name}`,
        lines: [
          { accountCode: '3400', accountName: 'Bank', description: `Capital from ${name}`, debit: initialCapital, credit: 0 },
          { accountCode, accountName: `Partners Account - ${name}`, description: `Capital injection`, debit: 0, credit: initialCapital },
        ],
        source: 'manual',
        totalDebit: initialCapital,
        totalCredit: initialCapital,
        isBalanced: true,
      });
    }

    return NextResponse.json({ partner }, { status: 201 });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
