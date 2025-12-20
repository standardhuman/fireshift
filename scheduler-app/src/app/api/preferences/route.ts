import { NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { getSession } from '@/lib/auth';

export async function GET() {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const preferences = await prisma.preference.findMany({
      where: { userId: session.id },
      include: {
        shift: true,
      },
      orderBy: {
        shift: {
          startTime: 'asc',
        },
      },
    });

    return NextResponse.json(preferences);
  } catch (error) {
    console.error('Error fetching preferences:', error);
    return NextResponse.json(
      { error: 'Failed to fetch preferences' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { preferences } = await request.json();

    // Get the user's shift lead record
    const shiftLead = await prisma.shiftLead.findUnique({
      where: { userId: session.id },
    });

    if (!shiftLead) {
      return NextResponse.json(
        { error: 'Shift lead profile not found' },
        { status: 404 }
      );
    }

    // Delete existing preferences for this user
    await prisma.preference.deleteMany({
      where: { userId: session.id },
    });

    // Create new preferences
    const createdPreferences = await prisma.preference.createMany({
      data: preferences.map((pref: { shiftId: string; preferenceLevel: number }) => ({
        userId: session.id,
        leadId: shiftLead.id,
        shiftId: pref.shiftId,
        preferenceLevel: pref.preferenceLevel,
        isSubmitted: true,
        submittedAt: new Date(),
      })),
    });

    return NextResponse.json({ 
      success: true, 
      count: createdPreferences.count 
    });
  } catch (error) {
    console.error('Error saving preferences:', error);
    return NextResponse.json(
      { error: 'Failed to save preferences' },
      { status: 500 }
    );
  }
}