import { NextResponse } from 'next/server';
import { getSession } from '@/lib/auth/session';
import { connectToDatabase } from '@/lib/db';
import { User } from '@/models/User';
import { Student } from '@/models/Student';

export async function GET() {
  try {
    const session = await getSession();

    if (!session) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized. No active session.' },
        { status: 401 }
      );
    }

    await connectToDatabase();
    const user = await User.findById(session.userId).lean();

    if (!user || !user.isActive) {
      return NextResponse.json(
        { success: false, error: 'User account not found or deactivated.' },
        { status: 401 }
      );
    }

    let studentProfile = null;
    if (user.role === 'STUDENT') {
      studentProfile = await Student.findOne({ user: user._id }).lean();
    }

    return NextResponse.json({
      success: true,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        phoneNumber: user.phoneNumber,
        avatarUrl: user.avatarUrl,
        studentProfile,
      },
    });
  } catch (error: unknown) {
    console.error('Error fetching current user:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to retrieve user profile.' },
      { status: 500 }
    );
  }
}
