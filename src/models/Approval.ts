import mongoose, { Schema, Document, Model } from 'mongoose';

export type ApprovalType =
  | 'SHORTLIST'
  | 'SCHEDULE_CHANGE'
  | 'EXCEPTION_RESOLUTION'
  | 'FINAL_SELECTION'
  | 'PANEL_REALLOCATION';

export type ApprovalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface IApproval extends Document {
  type: ApprovalType;
  title: string;
  description: string;
  affectedEntityType: 'DRIVE' | 'INTERVIEW' | 'STUDENT' | 'PANEL' | 'SCHEDULE';
  affectedEntityId?: mongoose.Types.ObjectId;
  affectedEntityName?: string;
  proposedResolution?: Record<string, unknown>;
  impactSummary: string; // e.g. "8 interviews affected due to Panel A unavailability"
  status: ApprovalStatus;
  requestedByAgent: string; // e.g. "Exception Handler Agent" or "Scheduling Agent"
  decidedBy?: mongoose.Types.ObjectId; // Placement Officer User ID
  decisionNotes?: string;
  decidedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const ApprovalSchema = new Schema<IApproval>(
  {
    type: {
      type: String,
      enum: [
        'SHORTLIST',
        'SCHEDULE_CHANGE',
        'EXCEPTION_RESOLUTION',
        'FINAL_SELECTION',
        'PANEL_REALLOCATION',
      ],
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
    },
    affectedEntityType: {
      type: String,
      enum: ['DRIVE', 'INTERVIEW', 'STUDENT', 'PANEL', 'SCHEDULE'],
      required: true,
    },
    affectedEntityId: {
      type: Schema.Types.ObjectId,
    },
    affectedEntityName: {
      type: String,
    },
    proposedResolution: {
      type: Schema.Types.Mixed,
    },
    impactSummary: {
      type: String,
      required: true,
    },
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },
    requestedByAgent: {
      type: String,
      default: 'Agent Orchestrator',
    },
    decidedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    decisionNotes: {
      type: String,
    },
    decidedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

export const Approval: Model<IApproval> =
  mongoose.models.Approval || mongoose.model<IApproval>('Approval', ApprovalSchema);
