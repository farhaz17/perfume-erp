import { NextRequest, NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Inventory from '@/models/Inventory';
import { shopifyFetch } from '@/lib/shopify';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    await connectDB();
    const { id } = await params;
    const { quantity, costPrice } = await req.json();

    const item = await Inventory.findById(id);
    if (!item) return NextResponse.json({ error: 'Not found' }, { status: 404 });

    // Push qty update to Shopify
    if (quantity !== undefined && item.locationId) {
      await shopifyFetch('/inventory_levels/set.json', {
        method: 'POST',
        body: JSON.stringify({
          location_id: parseInt(item.locationId),
          inventory_item_id: parseInt(item.shopifyInventoryItemId),
          available: quantity,
        }),
      });
      item.quantity = quantity;
    }

    if (costPrice !== undefined) item.costPrice = costPrice;
    item.lastSyncedAt = new Date();
    await item.save();

    return NextResponse.json({ item });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
