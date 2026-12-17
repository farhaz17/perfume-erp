import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Expense from '@/models/Expense';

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

    // By category
    const byCategory = await Expense.aggregate([
      { $match: matchStage },
      { $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } },
      { $sort: { total: -1 } },
    ]);

    // By account
    const byAccount = await Expense.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: '$accountCode',
          accountName: { $first: '$accountName' },
          category: { $first: '$category' },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);

    // Monthly trend
    const monthly = await Expense.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { year: { $year: '$date' }, month: { $month: '$date' } },
          total: { $sum: '$amount' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ]);

    const grandTotal = byCategory.reduce((s, c) => s + c.total, 0);

    const monthlyFormatted = monthly.map(m => ({
      label: new Date(m._id.year, m._id.month - 1).toLocaleDateString('en-AE', { month: 'short', year: 'numeric' }),
      total: m.total,
      count: m.count,
    }));

    return NextResponse.json({ byCategory, byAccount, monthly: monthlyFormatted, grandTotal });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
