import { NextResponse } from 'next/server';
import { executeMasterSeed } from '@/lib/seedData';

export async function POST() {
  try {
    const summary = await executeMasterSeed();
    return NextResponse.json({
      success: true,
      message: 'Master placement demo dataset seeded successfully!',
      summary,
    });
  } catch (error: unknown) {
    console.error('API Seeding error:', error);
    return NextResponse.json(
      { success: false, error: error instanceof Error ? error.message : 'Database seeding failed' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return POST();
}
