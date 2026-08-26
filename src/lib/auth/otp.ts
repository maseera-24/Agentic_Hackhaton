import crypto from 'crypto';
import bcrypt from 'bcryptjs';

/**
 * Generates a cryptographically random 6-digit OTP code.
 */
export function generateOtpCode(): string {
  // Generate random integer between 100000 and 999999
  const randomInt = crypto.randomInt(100000, 1000000);
  return randomInt.toString();
}

/**
 * Hashes an OTP code with a salt for secure database storage.
 */
export async function hashOtp(otp: string): Promise<string> {
  const salt = await bcrypt.genSalt(10);
  return bcrypt.hash(otp, salt);
}

/**
 * Compares a plain OTP code against the stored hash.
 */
export async function verifyOtpHash(otp: string, hash: string): Promise<boolean> {
  return bcrypt.compare(otp, hash);
}
