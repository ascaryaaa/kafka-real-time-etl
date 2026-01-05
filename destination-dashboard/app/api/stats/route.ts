import { NextResponse } from 'next/server';
import { destinationDatabase } from '@/lib/database';

export async function GET() {
  try {
    const stats = await destinationDatabase.getStats();
    return NextResponse.json(stats);
  } catch (error) {
    console.error('Failed to fetch stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 }
    );
  }
}