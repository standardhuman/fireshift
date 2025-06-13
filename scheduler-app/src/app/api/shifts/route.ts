import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  try {
    // Note: Shifts are public data visible to all authenticated users
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const shifts = await prisma.shift.findMany({
      orderBy: {
        startTime: 'asc',
      },
      take: 50,
      include: {
        schedules: {
          where: {
            userId: session.id,
          },
          include: {
            lead: true,
          },
        },
        preferences: {
          where: {
            userId: session.id,
          },
        },
      },
    });
    
    return NextResponse.json(shifts);
  } catch (error) {
    console.error('Error fetching shifts:', error);
    return NextResponse.json(
      { error: 'Failed to fetch shifts' },
      { status: 500 }
    );
  }
}