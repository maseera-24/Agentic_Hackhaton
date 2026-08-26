import mongoose, { Schema, Document, Model } from 'mongoose';

export type DriveStatus = 'UPCOMING' | 'ACTIVE' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';

export interface IDriveStage {
  name: string;
  order: number;
  scheduledDate?: Date;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
}

export interface IPlacementDrive extends Document {
  company: mongoose.Types.ObjectId;
  jobDescription: mongoose.Types.ObjectId;
  title: string;
  role: string;
  packageLpa: number;
  location: string;
  status: DriveStatus;
  stages: IDriveStage[];
  applicationDeadline: Date;
  driveDate: Date;
  applicationCount: number;
  eligibleCount: number;
  shortlistedCount: number;
  interviewScheduledCount: number;
  selectedCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const PlacementDriveSchema = new Schema<IPlacementDrive>(
  {
    company: {
      type: Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    jobDescription: {
      type: Schema.Types.ObjectId,
      ref: 'JobDescription',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    role: {
      type: String,
      required: true,
      trim: true,
    },
    packageLpa: {
      type: Number,
      required: true,
    },
    location: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['UPCOMING', 'ACTIVE', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'],
      default: 'ACTIVE',
      index: true,
    },
    stages: [
      {
        name: { type: String, required: true },
        order: { type: Number, required: true },
        scheduledDate: { type: Date },
        status: {
          type: String,
          enum: ['PENDING', 'IN_PROGRESS', 'COMPLETED'],
          default: 'PENDING',
        },
      },
    ],
    applicationDeadline: {
      type: Date,
      required: true,
    },
    driveDate: {
      type: Date,
      required: true,
    },
    applicationCount: { type: Number, default: 0 },
    eligibleCount: { type: Number, default: 0 },
    shortlistedCount: { type: Number, default: 0 },
    interviewScheduledCount: { type: Number, default: 0 },
    selectedCount: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

export const PlacementDrive: Model<IPlacementDrive> =
  mongoose.models.PlacementDrive ||
  mongoose.model<IPlacementDrive>('PlacementDrive', PlacementDriveSchema);
