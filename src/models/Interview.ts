import mongoose, { Schema, Document, Model } from 'mongoose';

export type InterviewStatus =
  | 'SCHEDULED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'RESCHEDULED'
  | 'EXCEPTION_AFFECTED';

export type ConflictStatus = 'NONE' | 'WARNING' | 'CONFLICT';

export interface IInterview extends Document {
  student: mongoose.Types.ObjectId;
  placementDrive: mongoose.Types.ObjectId;
  company: mongoose.Types.ObjectId;
  panel: mongoose.Types.ObjectId;
  room: mongoose.Types.ObjectId;
  roundName: string;
  interviewDate: string; // YYYY-MM-DD
  startTime: string; // e.g. "10:00"
  endTime: string; // e.g. "10:45"
  durationMinutes: number;
  status: InterviewStatus;
  feedbackScore?: number;
  feedbackNotes?: string;
  isException: boolean;
  exceptionType?: 'PANEL_UNAVAILABLE' | 'ROOM_UNAVAILABLE' | 'STUDENT_UNAVAILABLE' | 'TIME_CONFLICT';
  exceptionMessage?: string;
  schedulingSource?: string;
  schedulingReason?: string;
  conflictStatus?: ConflictStatus;
  conflictTypes?: string[];
  proposedByAgent?: boolean;
  humanApproved?: boolean;
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const InterviewSchema = new Schema<IInterview>(
  {
    student: {
      type: Schema.Types.ObjectId,
      ref: 'Student',
      required: true,
      index: true,
    },
    placementDrive: {
      type: Schema.Types.ObjectId,
      ref: 'PlacementDrive',
      required: true,
      index: true,
    },
    company: {
      type: Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    panel: {
      type: Schema.Types.ObjectId,
      ref: 'Panel',
      required: true,
      index: true,
    },
    room: {
      type: Schema.Types.ObjectId,
      ref: 'Room',
      required: true,
      index: true,
    },
    roundName: {
      type: String,
      required: true,
      default: 'Technical Round 1',
    },
    interviewDate: {
      type: String,
      required: true,
      index: true,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: {
      type: String,
      required: true,
    },
    durationMinutes: {
      type: Number,
      default: 45,
    },
    status: {
      type: String,
      enum: [
        'SCHEDULED',
        'IN_PROGRESS',
        'COMPLETED',
        'CANCELLED',
        'RESCHEDULED',
        'EXCEPTION_AFFECTED',
      ],
      default: 'SCHEDULED',
      index: true,
    },
    feedbackScore: {
      type: Number,
      min: 0,
      max: 100,
    },
    feedbackNotes: {
      type: String,
    },
    isException: {
      type: Boolean,
      default: false,
      index: true,
    },
    exceptionType: {
      type: String,
      enum: ['PANEL_UNAVAILABLE', 'ROOM_UNAVAILABLE', 'STUDENT_UNAVAILABLE', 'TIME_CONFLICT'],
    },
    exceptionMessage: {
      type: String,
    },
    schedulingSource: {
      type: String,
      default: 'Interview Scheduling Engine',
    },
    schedulingReason: {
      type: String,
    },
    conflictStatus: {
      type: String,
      enum: ['NONE', 'WARNING', 'CONFLICT'],
      default: 'NONE',
    },
    conflictTypes: [{ type: String }],
    proposedByAgent: {
      type: Boolean,
      default: true,
    },
    humanApproved: {
      type: Boolean,
      default: true,
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

export const Interview: Model<IInterview> =
  mongoose.models.Interview || mongoose.model<IInterview>('Interview', InterviewSchema);
