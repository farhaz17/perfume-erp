import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import JournalEntry from '@/models/JournalEntry';
import Account from '@/models/Account';

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const asOf = searchParams.get('asOf');

    const matchStage: Record<string, unknown> = {};
    if (asOf) matchStage.date = { $lte: new Date(asOf) };

    const lines = await JournalEntry.aggregate([
      { $match: matchStage },
      { $unwind: '$lines' },
      {
        $group: {
          _id: '$lines.accountCode',
          accountName: { $first: '$lines.accountName' },
          totalDebit: { $sum: '$lines.debit' },
          totalCredit: { $sum: '$lines.credit' },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    // Enrich with account type/category from Account collection
    const accounts = await Account.find({}, { code: 1, type: 1, category: 1, normalBalance: 1 });
    const accMap = Object.fromEntries(accounts.map(a => [a.code, a]));

    const rows = lines.map(l => {
      const acc = accMap[l._id];
      const balance = acc?.normalBalance === 'debit'
        ? l.totalDebit - l.totalCredit
        : l.totalCredit - l.totalDebit;
      return {
        code: l._id,
        name: l.accountName,
        type: acc?.type || '',
        category: acc?.category || '',
        normalBalance: acc?.normalBalance || 'debit',
        totalDebit: l.totalDebit,
        totalCredit: l.totalCredit,
        balance,
      };
    });

    const grandDebit = rows.reduce((s, r) => s + r.totalDebit, 0);
    const grandCredit = rows.reduce((s, r) => s + r.totalCredit, 0);
    const isBalanced = Math.abs(grandDebit - grandCredit) < 0.01;

    return NextResponse.json({ rows, grandDebit, grandCredit, isBalanced });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
