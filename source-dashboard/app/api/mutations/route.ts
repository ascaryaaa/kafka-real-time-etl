import { NextRequest, NextResponse } from 'next/server';
import { database } from '@/lib/database';
import { kafkaProducer } from '@/lib/kafka';

export async function GET() {
  try {
    const mutations = await database.getAllMutations();
    return NextResponse.json(mutations);
  } catch (error) {
    console.error('Failed to fetch mutations:', error);
    return NextResponse.json(
      { error: 'Failed to fetch mutations' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, rekening, amount, description } = body;

    // Validate required fields
    if (!id || !rekening) {
      return NextResponse.json(
        { error: 'ID and rekening are required' },
        { status: 400 }
      );
    }

    // Save to database first
    await database.addMutation({
      id,
      rekening,
      amount: amount || 0,
      description: description || '',
    });

    console.log(`New mutation added to database: ${id} for rekening ${rekening}`);

    // Try to send to Kafka, but don't fail if Kafka is unavailable
    try {
      await kafkaProducer.sendMutation({
        id,
        rekening,
        amount: amount || 0,
        description: description || '',
        timestamp: new Date().toISOString(),
      });
      console.log(`Message sent to Kafka: ${id}`);
    } catch (kafkaError) {
      console.warn('Failed to send to Kafka, but database operation succeeded:', kafkaError);
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Mutation added successfully' 
    });
  } catch (error) {
    console.error('Failed to add mutation:', error);
    return NextResponse.json(
      { error: 'Failed to add mutation' },
      { status: 500 }
    );
  }
}