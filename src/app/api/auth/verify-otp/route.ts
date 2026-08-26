import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db';
import { User } from '@/models/User';
import { Student } from '@/models/Student';
import { OtpVerification } from '@/models/OtpVerification';
import { verifyOtpHash } from '@/lib/auth/otp';
import { setSessionCookie } from '@/lib/auth/session';

const verifyOtpSchema = z.object({
  email: z.string().email('Please enter a valid email address').toLowerCase().trim(),
  role: z.enum(['OFFICER', 'STUDENT']),
  otp: z.string().length(6, 'Verification code must be exactly 6 digits').regex(/^\d{6}$/, 'Code must contain only digits'),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parseResult = verifyOtpSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: parseResult.error.issues?.[0]?.message || 'Invalid verification request',
        },
        { status: 400 }
      );
    }

    const { email, role, otp } = parseResult.data;

    await connectToDatabase();

    // Find the latest active OTP record for this email and role
    const otpRecord = await OtpVerification.findOne({
      email,
      role,
      isUsed: false,
    }).sort({ createdAt: -1 });

    if (!otpRecord) {
      return NextResponse.json(
        {
          success: false,
          error: 'No active OTP request found. Please request a new verification code.',
        },
        { status: 400 }
      );
    }

    // Check if expired
    if (new Date() > new Date(otpRecord.expiresAt)) {
      await OtpVerification.deleteOne({ _id: otpRecord._id });
      return NextResponse.json(
        {
          success: false,
          error: 'Verification code has expired. Please request a new one.',
        },
        { status: 400 }
      );
    }

    // Check attempts limit
    if (otpRecord.attempts >= otpRecord.maxAttempts) {
      await OtpVerification.deleteOne({ _id: otpRecord._id });
      return NextResponse.json(
        {
          success: false,
          error: 'Maximum verification attempts exceeded. Please request a new OTP.',
        },
        { status: 429 }
      );
    }

    // Verify OTP hash
    const isValid = await verifyOtpHash(otp, otpRecord.otpHash);

    if (!isValid) {
      otpRecord.attempts += 1;
      await otpRecord.save();

      const remaining = otpRecord.maxAttempts - otpRecord.attempts;
      if (remaining <= 0) {
        await OtpVerification.deleteOne({ _id: otpRecord._id });
        return NextResponse.json(
          {
            success: false,
            error: 'Maximum attempts exceeded. This verification code is now invalidated. Please request a new code.',
          },
          { status: 400 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          error: `Incorrect verification code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining.`,
        },
        { status: 400 }
      );
    }

    // Mark OTP as used
    otpRecord.isUsed = true;
    await otpRecord.save();

    // Fetch user details
    const user = await User.findOne({ email, role, isActive: true });
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: 'User account not found or deactivated.',
        },
        { status: 404 }
      );
    }

    // If student, attach student profile ID
    let studentId: string | undefined;
    if (user.role === 'STUDENT') {
      const student = await Student.findOne({ user: user._id });
      if (student) {
        studentId = student._id.toString();
      }
    }

    // Create and set secure session cookie
    await setSessionCookie({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      name: user.name,
    });

    const redirectUrl = user.role === 'OFFICER' ? '/officer' : '/student';

    return NextResponse.json({
      success: true,
      message: 'Authentication successful',
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        studentId,
      },
      redirectUrl,
    });
  } catch (error: unknown) {
    console.error('Error in verify-otp API:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'An error occurred during verification.',
      },
      { status: 500 }
    );
  }
}
