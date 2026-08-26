import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IStudentSkill {
  name: string;
  category: 'Programming' | 'Framework' | 'Database' | 'Cloud' | 'Core' | 'Other';
  proficiency: number; // 1 to 100
}

export interface IStudentProject {
  title: string;
  description: string;
  technologies: string[];
  link?: string;
}

export interface IStudentCertification {
  title: string;
  issuer: string;
  year: number;
}

export interface IStudent extends Document {
  user: mongoose.Types.ObjectId;
  usn: string; // University Seat / Roll Number
  branch: string; // e.g. "Computer Science", "Information Science", "ECE", "Mechanical"
  cgpa: number; // e.g. 8.75
  activeBacklogs: number; // e.g. 0
  historyOfBacklogs: number; // e.g. 0
  graduationYear: number; // e.g. 2026
  skills: IStudentSkill[];
  projects: IStudentProject[];
  certifications: IStudentCertification[];
  resumeText?: string;
  resumeUrl?: string;
  placementReadinessScore: number; // 0 to 100
  placementStatus: 'UNPLACED' | 'SHORTLISTED' | 'INTERVIEWING' | 'PLACED' | 'OPTED_OUT';
  placedCompany?: string;
  placedPackage?: number; // in LPA
  createdAt: Date;
  updatedAt: Date;
}

const StudentSchema = new Schema<IStudent>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    usn: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      index: true,
    },
    branch: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    cgpa: {
      type: Number,
      required: true,
      min: 0,
      max: 10,
      index: true,
    },
    activeBacklogs: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    historyOfBacklogs: {
      type: Number,
      default: 0,
      min: 0,
    },
    graduationYear: {
      type: Number,
      required: true,
      index: true,
    },
    skills: [
      {
        name: { type: String, required: true, trim: true },
        category: {
          type: String,
          enum: ['Programming', 'Framework', 'Database', 'Cloud', 'Core', 'Other'],
          default: 'Other',
        },
        proficiency: { type: Number, min: 0, max: 100, default: 70 },
      },
    ],
    projects: [
      {
        title: { type: String, required: true },
        description: { type: String, required: true },
        technologies: [{ type: String }],
        link: { type: String },
      },
    ],
    certifications: [
      {
        title: { type: String, required: true },
        issuer: { type: String, required: true },
        year: { type: Number, required: true },
      },
    ],
    resumeText: {
      type: String,
    },
    resumeUrl: {
      type: String,
    },
    placementReadinessScore: {
      type: Number,
      default: 75,
      min: 0,
      max: 100,
    },
    placementStatus: {
      type: String,
      enum: ['UNPLACED', 'SHORTLISTED', 'INTERVIEWING', 'PLACED', 'OPTED_OUT'],
      default: 'UNPLACED',
      index: true,
    },
    placedCompany: {
      type: String,
    },
    placedPackage: {
      type: Number,
    },
  },
  {
    timestamps: true,
  }
);

export const Student: Model<IStudent> =
  mongoose.models.Student || mongoose.model<IStudent>('Student', StudentSchema);
