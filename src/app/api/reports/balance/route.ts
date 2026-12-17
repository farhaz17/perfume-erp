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
    if (asOf) matchStage.date = { $lte: new Date(asOf + 'T23:59:59') };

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

    const accounts = await Account.find({}, { code: 1, type: 1, category: 1, normalBalance: 1, name: 1 });
    const accMap = Object.fromEntries(accounts.map(a => [a.code, a]));

    interface BSRow { code: string; name: string; balance: number; }
    const fixedAssets: BSRow[] = [];
    const currentAssets: BSRow[] = [];
    const currentLiabilities: BSRow[] = [];
    const equity: BSRow[] = [];

    // Also compute net profit from P&L (retained earnings)
    let revenue = 0, cogs = 0, expenses = 0;

    for (const l of lines) {
      const acc = accMap[l._id];
      const code = l._id as string;
      const balance = acc?.normalBalance === 'debit'
        ? l.totalDebit - l.totalCredit
        : l.totalCredit - l.totalDebit;

      if (code.startsWith('5')) revenue += balance;
      else if (code.startsWith('6')) revenue -= balance;
      else if (code.startsWith('7')) cogs += balance;
      else if (code.startsWith('8')) expenses += balance;
      else if (acc?.category === 'Fixed Asset') fixedAssets.push({ code, name: l.accountName, balance });
      else if (acc?.category === 'Current Asset') currentAssets.push({ code, name: l.accountName, balance });
      else if (acc?.category === 'Current Liability' || acc?.category === 'Long-term Liability')
        currentLiabilities.push({ code, name: l.accountName, balance });
      else if (acc?.type === 'Equity') equity.push({ code, name: l.accountName, balance });
    }

    const netProfit = revenue - cogs - expenses;
    const totalFixedAssets = fixedAssets.reduce((s, r) => s + r.balance, 0);
    const totalCurrentAssets = currentAssets.reduce((s, r) => s + r.balance, 0);
    const totalAssets = totalFixedAssets + totalCurrentAssets;
    const totalLiabilities = currentLiabilities.reduce((s, r) => s + r.balance, 0);
    const totalEquity = equity.reduce((s, r) => s + r.balance, 0) + netProfit;
    const totalLiabilitiesEquity = totalLiabilities + totalEquity;

    return NextResponse.json({
      fixedAssets, currentAssets, currentLiabilities, equity,
      totalFixedAssets, totalCurrentAssets, totalAssets,
      totalLiabilities, totalEquity, totalLiabilitiesEquity,
      netProfit,
      isBalanced: Math.abs(totalAssets - totalLiabilitiesEquity) < 0.01,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
