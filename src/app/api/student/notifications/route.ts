import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { Notification } from '@/models/Notification';
import mongoose from 'mongoose';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    await connectToDatabase();
    const notifications = await Notification.find({
      recipientUser: new mongoose.Types.ObjectId(session.userId),
    })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    const unreadCount = notifications.filter((n) => !n.isRead).length;

    return NextResponse.json({
      success: true,
      data: {
        total: notifications.length,
        unreadCount,
        notifications: notifications.map((n: any) => ({
          id: n._id.toString(),
          title: n.title,
          message: n.message,
          type: n.type,
          isRead: n.isRead,
          actionUrl: n.actionUrl,
          relatedEntityType: n.relatedEntityType,
          createdAt: n.createdAt,
        })),
      },
    });
  } catch (error: unknown) {
    console.error('Notifications fetch error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve notifications.',
      },
      { status: 500 }
    );
  }
}
