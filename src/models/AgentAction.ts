import mongoose, { Schema, Document, Model } from 'mongoose';

export type AgentStatus = 'SUCCESS' | 'WARNING' | 'FAILED' | 'REQUIRES_APPROVAL' | 'IN_PROGRESS';

export interface IAgentAction extends Document {
  agentName: string; // e.g. "JD Analysis Agent", "Eligibility Engine", "Scheduling Agent", "Exception Handler"
  actionType: string; // e.g. "PARSE_JD", "CHECK_ELIGIBILITY", "DETECT_CONFLICT", "REALLOCATE_PANEL"
  reason: string;
  inputData?: Record<string, unknown>;
  outputData?: Record<string, unknown>;
  status: AgentStatus;
  humanApproved?: boolean;
  approvalId?: mongoose.Types.ObjectId;
  affectedEntitiesCount: number;
  affectedSummary?: string;
  timestamp: Date;
  createdAt: Date;
  updatedAt: Date;
}

const AgentActionSchema = new Schema<IAgentAction>(
  {
    agentName: {
      type: String,
      required: true,
      index: true,
    },
    actionType: {
      type: String,
      required: true,
      index: true,
    },
    reason: {
      type: String,
      required: true,
    },
    inputData: {
      type: Schema.Types.Mixed,
    },
    outputData: {
      type: Schema.Types.Mixed,
    },
    status: {
      type: String,
      enum: ['SUCCESS', 'WARNING', 'FAILED', 'REQUIRES_APPROVAL', 'IN_PROGRESS'],
      default: 'SUCCESS',
      index: true,
    },
    humanApproved: {
      type: Boolean,
    },
    approvalId: {
      type: Schema.Types.ObjectId,
      ref: 'Approval',
    },
    affectedEntitiesCount: {
      type: Number,
      default: 0,
    },
    affectedSummary: {
      type: String,
    },
    timestamp: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const AgentAction: Model<IAgentAction> =
  mongoose.models.AgentAction ||
  mongoose.model<IAgentAction>('AgentAction', AgentActionSchema);
