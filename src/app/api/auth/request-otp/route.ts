import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { connectToDatabase } from '@/lib/db';
import { User, UserRole } from '@/models/User';
import { OtpVerification } from '@/models/OtpVerification';
import { generateOtpCode, hashOtp } from '@/lib/auth/otp';
import { sendOtpEmail } from '@/lib/auth/email';

const requestOtpSchema = z.object({
  email: z.string().email('Please enter a valid email address').toLowerCase().trim(),
  role: z.enum(['OFFICER', 'STUDENT']),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parseResult = requestOtpSchema.safeParse(body);

    if (!parseResult.success) {
      return NextResponse.json(
        {
          success: false,
          error: parseResult.error.issues?.[0]?.message || 'Invalid input data',
        },
        { status: 400 }
      );
    }

    const { email, role } = parseResult.data;

    await connectToDatabase();

    // Check if user exists in the database
    const user = await User.findOne({ email, isActive: true });

    // Validate that user exists AND role matches selected role
    if (!user || user.role !== role) {
      return NextResponse.json(
        {
          success: false,
          error: 'This email is not registered for the selected role.',
        },
        { status: 403 }
      );
    }

    // Invalidate any existing unused OTPs for this email & role
    await OtpVerification.deleteMany({ email, role });

    // Generate secure 6-digit OTP
    const otpCode = generateOtpCode();
    const otpHash = await hashOtp(otpCode);
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes expiration

    // Save hashed OTP
    await OtpVerification.create({
      email,
      role: role as UserRole,
      otpHash,
      attempts: 0,
      maxAttempts: 3,
      expiresAt,
      isUsed: false,
    });

    // Send email dispatch (mock or real)
    await sendOtpEmail(email, otpCode, role);

    // In development / demo mode, return the OTP in the response for instantaneous hackathon testing
    const isDev = process.env.NODE_ENV !== 'production' || process.env.MOCK_EMAIL_MODE === 'true';

    return NextResponse.json({
      success: true,
      message: `A 6-digit verification code has been sent to ${email}.`,
      expiresInSeconds: 300,
      mockOtp: isDev ? otpCode : undefined,
    });
  } catch (error: unknown) {
    console.error('Error in request-otp API:', error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : 'An unexpected error occurred. Please try again.',
      },
      { status: 500 }
    );
  }
}
