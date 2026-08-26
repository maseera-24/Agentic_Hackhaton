import mongoose, { Schema, Document, Model } from 'mongoose';

export type NotificationType = 'INFO' | 'SUCCESS' | 'WARNING' | 'ALERT' | 'INTERVIEW_INVITE' | 'EXCEPTION';

export interface INotification extends Document {
  recipientUser: mongoose.Types.ObjectId;
  title: string;
  message: string;
  type: NotificationType;
  isRead: boolean;
  actionUrl?: string;
  relatedEntityType?: 'DRIVE' | 'INTERVIEW' | 'APPROVAL' | 'APPLICATION';
  relatedEntityId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const NotificationSchema = new Schema<INotification>(
  {
    recipientUser: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ['INFO', 'SUCCESS', 'WARNING', 'ALERT', 'INTERVIEW_INVITE', 'EXCEPTION'],
      default: 'INFO',
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    actionUrl: {
      type: String,
    },
    relatedEntityType: {
      type: String,
      enum: ['DRIVE', 'INTERVIEW', 'APPROVAL', 'APPLICATION'],
    },
    relatedEntityId: {
      type: Schema.Types.ObjectId,
    },
  },
  {
    timestamps: true,
  }
);

export const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>('Notification', NotificationSchema);
