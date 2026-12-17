import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import JournalEntry from '@/models/JournalEntry';
import Account from '@/models/Account';

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    const matchStage: Record<string, unknown> = {};
    if (from || to) {
      matchStage.date = {};
      if (from) (matchStage.date as Record<string, unknown>).$gte = new Date(from);
      if (to) (matchStage.date as Record<string, unknown>).$lte = new Date(to + 'T23:59:59');
    }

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

    const accounts = await Account.find({}, { code: 1, type: 1, category: 1, normalBalance: 1 });
    const accMap = Object.fromEntries(accounts.map(a => [a.code, a]));

    const revenue: { code: string; name: string; amount: number }[] = [];
    const salesAdj: { code: string; name: string; amount: number }[] = [];
    const cogs: { code: string; name: string; amount: number }[] = [];
    const expenses: { code: string; name: string; amount: number }[] = [];

    for (const l of lines) {
      const acc = accMap[l._id];
      const code = l._id as string;
      const amount = acc?.normalBalance === 'credit'
        ? l.totalCredit - l.totalDebit
        : l.totalDebit - l.totalCredit;

      if (code.startsWith('5')) revenue.push({ code, name: l.accountName, amount });
      else if (code.startsWith('6')) salesAdj.push({ code, name: l.accountName, amount });
      else if (code.startsWith('7')) cogs.push({ code, name: l.accountName, amount });
      else if (code.startsWith('8')) expenses.push({ code, name: l.accountName, amount });
    }

    const totalRevenue = revenue.reduce((s, r) => s + r.amount, 0);
    const totalSalesAdj = salesAdj.reduce((s, r) => s + r.amount, 0);
    const netRevenue = totalRevenue - totalSalesAdj;
    const totalCOGS = cogs.reduce((s, r) => s + r.amount, 0);
    const grossProfit = netRevenue - totalCOGS;
    const totalExpenses = expenses.reduce((s, r) => s + r.amount, 0);
    const netProfit = grossProfit - totalExpenses;
    const grossMargin = netRevenue > 0 ? (grossProfit / netRevenue) * 100 : 0;
    const netMargin = netRevenue > 0 ? (netProfit / netRevenue) * 100 : 0;

    return NextResponse.json({
      revenue, salesAdj, cogs, expenses,
      totalRevenue, totalSalesAdj, netRevenue,
      totalCOGS, grossProfit, grossMargin,
      totalExpenses, netProfit, netMargin,
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
