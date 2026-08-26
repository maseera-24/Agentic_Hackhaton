import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ICompany extends Document {
  name: string;
  code: string; // e.g. "TECHNOVA"
  industry: string;
  website: string;
  logoUrl?: string;
  tier: 'TIER_1' | 'TIER_2' | 'TIER_3';
  description: string;
  headquarters: string;
  contactEmail: string;
  createdAt: Date;
  updatedAt: Date;
}

const CompanySchema = new Schema<ICompany>(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    code: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    industry: {
      type: String,
      required: true,
      trim: true,
    },
    website: {
      type: String,
      required: true,
    },
    logoUrl: {
      type: String,
    },
    tier: {
      type: String,
      enum: ['TIER_1', 'TIER_2', 'TIER_3'],
      default: 'TIER_1',
    },
    description: {
      type: String,
      required: true,
    },
    headquarters: {
      type: String,
      required: true,
    },
    contactEmail: {
      type: String,
      required: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Company: Model<ICompany> =
  mongoose.models.Company || mongoose.model<ICompany>('Company', CompanySchema);
