import mongoose, { Schema, Document, Model } from 'mongoose';

export type ApplicationStatus =
  | 'APPLIED'
  | 'ELIGIBLE'
  | 'NOT_ELIGIBLE'
  | 'SHORTLISTED'
  | 'ASSESSMENT'
  | 'INTERVIEW_SCHEDULED'
  | 'SELECTED'
  | 'REJECTED'
  | 'WITHDRAWN';

export interface IScoreBreakdown {
  skillsScore: number;
  cgpaScore: number;
  projectsScore: number;
  certsScore: number;
}

export interface IApplication extends Document {
  student: mongoose.Types.ObjectId;
  placementDrive: mongoose.Types.ObjectId;
  company: mongoose.Types.ObjectId;
  status: ApplicationStatus;
  isEligible: boolean;
  eligibilityReason?: string;
  eligibilityCheckedAt?: Date;
  failedRules?: string[];
  matchScore: number; // 0 to 100
  matchedSkills: string[];
  missingSkills: string[];
  scoreBreakdown?: IScoreBreakdown;
  rank?: number;
  shortlistRecommendation?: boolean;
  explanation?: string;
  appliedAt: Date;
  statusUpdatedAt: Date;
  officerRemarks?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ApplicationSchema = new Schema<IApplication>(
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
    status: {
      type: String,
      enum: [
        'APPLIED',
        'ELIGIBLE',
        'NOT_ELIGIBLE',
        'SHORTLISTED',
        'ASSESSMENT',
        'INTERVIEW_SCHEDULED',
        'SELECTED',
        'REJECTED',
        'WITHDRAWN',
      ],
      default: 'APPLIED',
      index: true,
    },
    isEligible: {
      type: Boolean,
      default: true,
    },
    eligibilityReason: {
      type: String,
    },
    eligibilityCheckedAt: {
      type: Date,
    },
    failedRules: [{ type: String }],
    matchScore: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
    },
    matchedSkills: [{ type: String }],
    missingSkills: [{ type: String }],
    scoreBreakdown: {
      skillsScore: { type: Number, default: 0 },
      cgpaScore: { type: Number, default: 0 },
      projectsScore: { type: Number, default: 0 },
      certsScore: { type: Number, default: 0 },
    },
    rank: {
      type: Number,
    },
    shortlistRecommendation: {
      type: Boolean,
      default: false,
    },
    explanation: {
      type: String,
    },
    appliedAt: {
      type: Date,
      default: Date.now,
    },
    statusUpdatedAt: {
      type: Date,
      default: Date.now,
    },
    officerRemarks: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate student applications for the same drive
ApplicationSchema.index({ student: 1, placementDrive: 1 }, { unique: true });

export const Application: Model<IApplication> =
  mongoose.models.Application ||
  mongoose.model<IApplication>('Application', ApplicationSchema);
