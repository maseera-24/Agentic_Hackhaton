import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { Room } from '@/models/Room';

export async function GET(req: NextRequest) {
  try {
    const session = await getSession();
    if (!session || session.role !== 'OFFICER') {
      return NextResponse.json(
        { success: false, error: 'Forbidden. Placement Officer credentials required.' },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const rooms = await Room.find({}).sort({ building: 1, floor: 1, roomNumber: 1 }).lean();

    return NextResponse.json({
      success: true,
      data: rooms.map((r: any) => ({
        id: r._id.toString(),
        roomNumber: r.roomNumber,
        building: r.building,
        floor: r.floor,
        capacity: r.capacity,
        equipment: r.equipment || [],
        isAvailable: r.isAvailable !== false,
      })),
    });
  } catch (error: unknown) {
    console.error('Rooms fetch error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to retrieve rooms.',
      },
      { status: 500 }
    );
  }
}
