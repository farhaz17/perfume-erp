import mongoose, { Schema, Document } from 'mongoose';

export interface IPartner extends Document {
  name: string;
  accountCode: string;
  sharePercent: number;
  capital: number;
  drawings: number;
  status: 'Active' | 'Inactive';
  createdAt: Date;
}

const PartnerSchema = new Schema<IPartner>(
  {
    name: { type: String, required: true },
    accountCode: { type: String, required: true, unique: true },
    sharePercent: { type: Number, required: true, min: 0, max: 100 },
    capital: { type: Number, default: 0 },
    drawings: { type: Number, default: 0 },
    status: { type: String, default: 'Active', enum: ['Active', 'Inactive'] },
  },
  { timestamps: true }
);

export default mongoose.models.Partner || mongoose.model<IPartner>('Partner', PartnerSchema);
