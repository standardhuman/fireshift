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
      shift_types: searchParams.get('shift_types')?.split(',').filter(Boolean)
    };

    const analyticsService = await AnalyticsService.create();
    const preferences = await analyticsService.getPreferenceAnalytics(filters);

    return NextResponse.json(preferences);
  } catch (error) {
    console.error('Error in preferences API:', error);
    return NextResponse.json(
      { error: 'Failed to fetch preference analytics' },
      { status: 500 }
    );
  }
}