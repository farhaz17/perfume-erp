import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Inventory from '@/models/Inventory';

export async function GET(req: NextRequest) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const search = searchParams.get('search') || '';

    const query: Record<string, unknown> = {};
    if (search) {
      query.$or = [
        { title: { $regex: search, $options: 'i' } },
        { sku: { $regex: search, $options: 'i' } },
      ];
    }

    const items = await Inventory.find(query).sort({ title: 1 });
    const totalItems = items.length;
    const totalValue = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const lowStock = items.filter(i => i.quantity <= 5).length;

    return NextResponse.json({ items, totalItems, totalValue, lowStock });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
