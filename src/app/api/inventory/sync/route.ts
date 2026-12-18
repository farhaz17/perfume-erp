import { NextResponse } from 'next/server';
import { connectDB } from '@/lib/db';
import Inventory from '@/models/Inventory';
import { shopifyFetch } from '@/lib/shopify';

interface ShopifyVariant {
  id: number; title: string; sku: string; price: string;
  inventory_quantity: number; inventory_item_id: number;
}
interface ShopifyProduct {
  id: number; title: string;
  variants: ShopifyVariant[];
}
interface ShopifyLocation { id: number; name: string; }

export async function POST() {
  try {
    await connectDB();

    // Get primary location (requires read_locations scope — optional, falls back gracefully)
    let locationId = '';
    try {
      const locData = await shopifyFetch<{ locations: ShopifyLocation[] }>('/locations.json');
      locationId = String(locData.locations[0]?.id || '');
    } catch {
      // read_locations scope not granted — inventory_quantity from product variants still syncs
    }

    // Get all products
    const prodData = await shopifyFetch<{ products: ShopifyProduct[] }>('/products.json?limit=250');
    const products = prodData.products;

    let synced = 0;
    for (const product of products) {
      for (const variant of product.variants) {
        await Inventory.findOneAndUpdate(
          { shopifyVariantId: String(variant.id) },
          {
            shopifyProductId: String(product.id),
            shopifyVariantId: String(variant.id),
            shopifyInventoryItemId: String(variant.inventory_item_id),
            title: product.variants.length > 1
              ? `${product.title} — ${variant.title}`
              : product.title,
            sku: variant.sku || '',
            price: parseFloat(variant.price),
            quantity: variant.inventory_quantity,
            locationId,
            lastSyncedAt: new Date(),
          },
          { upsert: true, new: true }
        );
        synced++;
      }
    }

    return NextResponse.json({ synced, products: products.length });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
