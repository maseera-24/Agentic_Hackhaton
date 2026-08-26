import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IRoom extends Document {
  roomNumber: string; // e.g. "Room 201", "Lab 402"
  building: string; // e.g. "Aryabhata Block", "Turing Computing Complex"
  floor: number;
  capacity: number;
  equipment: string[]; // e.g. ["Projector", "Whiteboard", "LAN Ethernet", "Video Conference"]
  isAvailable: boolean;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const RoomSchema = new Schema<IRoom>(
  {
    roomNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      index: true,
    },
    building: {
      type: String,
      required: true,
      trim: true,
    },
    floor: {
      type: Number,
      required: true,
    },
    capacity: {
      type: Number,
      default: 4,
    },
    equipment: [{ type: String }],
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    notes: {
      type: String,
    },
  },
  {
    timestamps: true,
  }
);

export const Room: Model<IRoom> =
  mongoose.models.Room || mongoose.model<IRoom>('Room', RoomSchema);
