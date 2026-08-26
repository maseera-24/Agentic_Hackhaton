import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IJdEligibility {
  minCgpa: number;
  allowedBranches: string[];
  maxBacklogsAllowed: number;
  graduationYear: number;
  otherCriteria?: string[];
}

export interface IJobDescription extends Document {
  company: mongoose.Types.ObjectId;
  title: string;
  role: string;
  packageLpa: number; // in LPA, e.g. 18.5
  location: string;
  jobType: 'FULL_TIME' | 'INTERN_TO_FTE' | 'INTERNSHIP';
  eligibility: IJdEligibility;
  requiredSkills: string[];
  preferredSkills: string[];
  interviewRounds: string[]; // e.g. ["Online Assessment", "Technical Round 1", "System Design", "HR"]
  rawText?: string;
  extractedByAgent: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const JobDescriptionSchema = new Schema<IJobDescription>(
  {
    company: {
      type: Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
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
    jobType: {
      type: String,
      enum: ['FULL_TIME', 'INTERN_TO_FTE', 'INTERNSHIP'],
      default: 'FULL_TIME',
    },
    eligibility: {
      minCgpa: { type: Number, required: true },
      allowedBranches: [{ type: String, required: true }],
      maxBacklogsAllowed: { type: Number, default: 0 },
      graduationYear: { type: Number, required: true },
      otherCriteria: [{ type: String }],
    },
    requiredSkills: [{ type: String, required: true }],
    preferredSkills: [{ type: String }],
    interviewRounds: [{ type: String }],
    rawText: { type: String },
    extractedByAgent: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

export const JobDescription: Model<IJobDescription> =
  mongoose.models.JobDescription ||
  mongoose.model<IJobDescription>('JobDescription', JobDescriptionSchema);
