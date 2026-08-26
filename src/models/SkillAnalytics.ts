import mongoose, { Schema, Document, Model } from 'mongoose';

export interface ISkillAnalytics extends Document {
  skillName: string;
  category: string;
  demandCount: number; // How many drives require this
  avgOfferedPackageLpa: number;
  studentsProficientCount: number; // Students having >= 70% proficiency
  skillGapPercentage: number; // Average gap across campus
  createdAt: Date;
  updatedAt: Date;
}

const SkillAnalyticsSchema = new Schema<ISkillAnalytics>(
  {
    skillName: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    category: {
      type: String,
      required: true,
    },
    demandCount: {
      type: Number,
      default: 0,
    },
    avgOfferedPackageLpa: {
      type: Number,
      default: 0,
    },
    studentsProficientCount: {
      type: Number,
      default: 0,
    },
    skillGapPercentage: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

export const SkillAnalytics: Model<ISkillAnalytics> =
  mongoose.models.SkillAnalytics ||
  mongoose.model<ISkillAnalytics>('SkillAnalytics', SkillAnalyticsSchema);
