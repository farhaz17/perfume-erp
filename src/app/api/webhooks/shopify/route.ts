import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { connectDB } from '@/lib/db';
import JournalEntry from '@/models/JournalEntry';
import Inventory from '@/models/Inventory';

async function nextJERef(): Promise<string> {
  const last = await JournalEntry.findOne().sort({ createdAt: -1 });
  if (!last) return 'JE-000001';
  const num = parseInt(last.reference.replace('JE-', '')) + 1;
  return `JE-${String(num).padStart(6, '0')}`;
}

function verifyHmac(body: string, hmacHeader: string): boolean {
  const secret = process.env.SHOPIFY_WEBHOOK_SECRET!;
  const digest = crypto.createHmac('sha256', secret).update(body, 'utf8').digest('base64');
  return digest === hmacHeader;
}

interface LineItem {
  variant_id: number; title: string; quantity: number;
  price: string; product_id: number;
}
interface ShopifyOrder {
  id: number; order_number: number; total_price: string;
  financial_status: string; line_items: LineItem[];
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const hmac = req.headers.get('x-shopify-hmac-sha256') || '';
    const topic = req.headers.get('x-shopify-topic') || '';

    if (!verifyHmac(rawBody, hmac)) {
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
    }

    await connectDB();
    const data = JSON.parse(rawBody);

    // ── orders/paid → Sales journal entry + reduce inventory
    if (topic === 'orders/paid') {
      const order = data as ShopifyOrder;
      const amount = parseFloat(order.total_price);
      const orderRef = `SO-${order.order_number}`;

      const alreadyPosted = await JournalEntry.findOne({ shopifyOrderId: String(order.id) });
      if (!alreadyPosted) {
        const reference = await nextJERef();
        await JournalEntry.create({
          reference,
          date: new Date(),
          narration: `Shopify Order #${order.order_number}`,
          lines: [
            { accountCode: '3400', accountName: 'Bank', description: orderRef, debit: amount, credit: 0 },
            { accountCode: '5100', accountName: 'Sales Income', description: orderRef, debit: 0, credit: amount },
          ],
          source: 'shopify_order',
          shopifyOrderId: String(order.id),
          totalDebit: amount, totalCredit: amount, isBalanced: true,
        });
      }

      // Reduce inventory for each line item
      for (const item of order.line_items) {
        await Inventory.findOneAndUpdate(
          { shopifyVariantId: String(item.variant_id) },
          { $inc: { quantity: -item.quantity }, lastSyncedAt: new Date() }
        );
      }
    }

    // ── orders/refunded → Refund journal entry
    if (topic === 'orders/refunded') {
      const order = data as ShopifyOrder;
      const amount = parseFloat(order.total_price);
      const reference = await nextJERef();
      await JournalEntry.create({
        reference,
        date: new Date(),
        narration: `Shopify Refund — Order #${order.order_number}`,
        lines: [
          { accountCode: '5100', accountName: 'Sales Income', description: `Refund #${order.order_number}`, debit: amount, credit: 0 },
          { accountCode: '3400', accountName: 'Bank', description: `Refund #${order.order_number}`, debit: 0, credit: amount },
        ],
        source: 'shopify_refund',
        shopifyOrderId: String(order.id),
        totalDebit: amount, totalCredit: amount, isBalanced: true,
      });
    }

    return NextResponse.json({ received: true });
  } catch (err) {
    console.error('[Webhook]', err);
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
