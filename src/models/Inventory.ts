import mongoose, { Schema, Document } from 'mongoose';

export interface IInventory extends Document {
  shopifyProductId: string;
  shopifyVariantId: string;
  shopifyInventoryItemId: string;
  title: string;
  sku: string;
  price: number;
  costPrice: number;
  quantity: number;
  locationId: string;
  lastSyncedAt: Date;
  createdAt: Date;
}

const InventorySchema = new Schema<IInventory>(
  {
    shopifyProductId: { type: String, required: true },
    shopifyVariantId: { type: String, required: true, unique: true },
    shopifyInventoryItemId: { type: String, required: true },
    title: { type: String, required: true },
    sku: { type: String, default: '' },
    price: { type: Number, default: 0 },
    costPrice: { type: Number, default: 0 },
    quantity: { type: Number, default: 0 },
    locationId: { type: String, default: '' },
    lastSyncedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.models.Inventory ||
  mongoose.model<IInventory>('Inventory', InventorySchema);
