import mongoose, { Schema, Document, Model } from 'mongoose';

export type ScheduleProposalStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface IProposedInterview {
  student: mongoose.Types.ObjectId;
  candidateName?: string;
  candidateUsn?: string;
  placementDrive: mongoose.Types.ObjectId;
  company: mongoose.Types.ObjectId;
  companyName?: string;
  panel: mongoose.Types.ObjectId;
  panelName?: string;
  room: mongoose.Types.ObjectId;
  roomNumber?: string;
  roundName: string;
  interviewDate: string; // YYYY-MM-DD
  startTime: string; // e.g. "09:00"
  endTime: string; // e.g. "09:45"
  durationMinutes: number;
  reason: string;
}

export interface IScheduleProposalConflict {
  type: string;
  severity: 'ERROR' | 'WARNING' | 'INFO';
  message: string;
  affectedCandidateName?: string;
  affectedPanelName?: string;
  affectedRoomNumber?: string;
  suggestedResolution?: string;
}

export interface IScheduleProposal extends Document {
  proposalCode: string;
  placementDrive: mongoose.Types.ObjectId;
  driveTitle?: string;
  companyName?: string;
  proposedInterviews: IProposedInterview[];
  conflicts: IScheduleProposalConflict[];
  status: ScheduleProposalStatus;
  generatedBy: string;
  approvedBy?: mongoose.Types.ObjectId;
  approvedAt?: Date;
  decisionNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ScheduleProposalSchema = new Schema<IScheduleProposal>(
  {
    proposalCode: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    placementDrive: {
      type: Schema.Types.ObjectId,
      ref: 'PlacementDrive',
      required: true,
      index: true,
    },
    driveTitle: {
      type: String,
    },
    companyName: {
      type: String,
    },
    proposedInterviews: [
      {
        student: { type: Schema.Types.ObjectId, ref: 'Student', required: true },
        candidateName: { type: String },
        candidateUsn: { type: String },
        placementDrive: { type: Schema.Types.ObjectId, ref: 'PlacementDrive', required: true },
        company: { type: Schema.Types.ObjectId, ref: 'Company', required: true },
        companyName: { type: String },
        panel: { type: Schema.Types.ObjectId, ref: 'Panel', required: true },
        panelName: { type: String },
        room: { type: Schema.Types.ObjectId, ref: 'Room', required: true },
        roomNumber: { type: String },
        roundName: { type: String, default: 'Technical Round 1' },
        interviewDate: { type: String, required: true },
        startTime: { type: String, required: true },
        endTime: { type: String, required: true },
        durationMinutes: { type: Number, default: 45 },
        reason: { type: String },
      },
    ],
    conflicts: [
      {
        type: { type: String, required: true },
        severity: { type: String, enum: ['ERROR', 'WARNING', 'INFO'], default: 'WARNING' },
        message: { type: String, required: true },
        affectedCandidateName: { type: String },
        affectedPanelName: { type: String },
        affectedRoomNumber: { type: String },
        suggestedResolution: { type: String },
      },
    ],
    status: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },
    generatedBy: {
      type: String,
      default: 'Interview Scheduling Engine',
    },
    approvedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    approvedAt: {
      type: Date,
    },
    decisionNotes: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

export const ScheduleProposal: Model<IScheduleProposal> =
  mongoose.models.ScheduleProposal ||
  mongoose.model<IScheduleProposal>('ScheduleProposal', ScheduleProposalSchema);
