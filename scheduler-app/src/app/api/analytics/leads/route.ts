import { NextResponse } from 'next/server';
import { AnalyticsService } from '@/lib/analytics-service';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse filters from query params
    const filters = {
      date_range: searchParams.get('start_date') && searchParams.get('end_date') 
        ? {
            start: new Date(searchParams.get('start_date')!),
            end: new Date(searchParams.get('end_date')!)
          }
        : undefined,
      shift_types: searchParams.get('shift_types')?.split(',').filter(Boolean),
      lead_ids: searchParams.get('lead_ids')?.split(',').filter(Boolean)
    };

    const analyticsService = await AnalyticsService.create();
    const scores = await analyticsService.getLeadSatisfactionScores(filters);

    return NextResponse.json(scores);
  } catch (error) {
    console.error('Error in leads API:', error);
    return NextResponse.json(
      { error: 'Failed to fetch lead scores' },
      { status: 500 }
    );
  }
}