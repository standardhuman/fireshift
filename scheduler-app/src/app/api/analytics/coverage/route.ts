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
      coverage_status: searchParams.get('coverage_status') as 'full' | 'partial' | 'empty' | undefined
    };

    const analyticsService = await AnalyticsService.create();
    const coverage = await analyticsService.getCoverageAnalytics(filters);

    return NextResponse.json(coverage);
  } catch (error) {
    console.error('Error in coverage API:', error);
    return NextResponse.json(
      { error: 'Failed to fetch coverage analytics' },
      { status: 500 }
    );
  }
}