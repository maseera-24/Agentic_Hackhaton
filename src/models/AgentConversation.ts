import mongoose, { Schema, Document, Model } from 'mongoose';
import { UserRole } from './User';

export interface IToolCallRecord {
  toolName: string;
  args: Record<string, unknown>;
  result: Record<string, unknown>;
  timestamp: Date;
}

export interface IAgentMessage {
  role: 'user' | 'model' | 'assistant' | 'system';
  content: string;
  toolCalls?: IToolCallRecord[];
  timestamp: Date;
}

export interface IAgentConversation extends Document {
  user: mongoose.Types.ObjectId;
  role: UserRole;
  title: string;
  activeDriveId?: mongoose.Types.ObjectId;
  messages: IAgentMessage[];
  status: 'ACTIVE' | 'ARCHIVED';
  createdAt: Date;
  updatedAt: Date;
}

const AgentConversationSchema = new Schema<IAgentConversation>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    role: {
      type: String,
      enum: ['OFFICER', 'STUDENT'],
      required: true,
    },
    title: {
      type: String,
      default: 'Placement AI Conversation',
      trim: true,
    },
    activeDriveId: {
      type: Schema.Types.ObjectId,
      ref: 'PlacementDrive',
    },
    messages: [
      {
        role: {
          type: String,
          enum: ['user', 'model', 'assistant', 'system'],
          required: true,
        },
        content: {
          type: String,
          required: true,
        },
        toolCalls: [
          {
            toolName: { type: String, required: true },
            args: { type: Schema.Types.Mixed },
            result: { type: Schema.Types.Mixed },
            timestamp: { type: Date, default: Date.now },
          },
        ],
        timestamp: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    status: {
      type: String,
      enum: ['ACTIVE', 'ARCHIVED'],
      default: 'ACTIVE',
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const AgentConversation: Model<IAgentConversation> =
  mongoose.models.AgentConversation ||
  mongoose.model<IAgentConversation>('AgentConversation', AgentConversationSchema);
