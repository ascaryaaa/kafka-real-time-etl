import { NextResponse } from 'next/server';
import { destinationDatabase } from '@/lib/database';

export async function GET() {
  try {
    const mutations = await destinationDatabase.getAllFilteredMutations();
    return NextResponse.json(mutations);
  } catch (error) {
    console.error('Failed to fetch filtered mutations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch filtered mutations' },
      { status: 500 }
    );
  }
}