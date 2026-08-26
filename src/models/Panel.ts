import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IPanelMember {
  name: string;
  email: string;
  designation: string;
  companyOrDept: string;
}

export interface IPanelAvailability {
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm (e.g. "09:30")
  endTime: string; // HH:mm (e.g. "17:30")
  isAvailable: boolean;
}

export interface IPanel extends Document {
  name: string; // e.g. "Panel A - Core Systems", "Panel B - Frontend/Fullstack"
  code: string; // e.g. "PANEL_A"
  members: IPanelMember[];
  specialization: string[];
  availability: IPanelAvailability[];
  maxDailyInterviews: number;
  status: 'ACTIVE' | 'UNAVAILABLE' | 'OCCUPIED' | 'CANCELLED';
  statusReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const PanelSchema = new Schema<IPanel>(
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
    members: [
      {
        name: { type: String, required: true },
        email: { type: String, required: true },
        designation: { type: String, required: true },
        companyOrDept: { type: String, required: true },
      },
    ],
    specialization: [{ type: String }],
    availability: [
      {
        date: { type: String, required: true },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        isAvailable: { type: Boolean, default: true },
      },
    ],
    maxDailyInterviews: {
      type: Number,
      default: 10,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'UNAVAILABLE', 'OCCUPIED', 'CANCELLED'],
      default: 'ACTIVE',
      index: true,
    },
    statusReason: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

export const Panel: Model<IPanel> =
  mongoose.models.Panel || mongoose.model<IPanel>('Panel', PanelSchema);
