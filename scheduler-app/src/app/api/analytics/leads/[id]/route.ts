import { NextResponse } from 'next/server';
import { AnalyticsService } from '@/lib/analytics-service';

export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const leadId = params.id;
    
    if (!leadId) {
      return NextResponse.json(
        { error: 'Lead ID is required' },
        { status: 400 }
      );
    }

    const analyticsService = await AnalyticsService.create();
    const analytics = await analyticsService.getLeadAnalytics(leadId);

    if (!analytics) {
      return NextResponse.json(
        { error: 'Lead not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(analytics);
  } catch (error) {
    console.error('Error in lead detail API:', error);
    return NextResponse.json(
      { error: 'Failed to fetch lead analytics' },
      { status: 500 }
    );
  }
}