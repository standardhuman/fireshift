import { NextResponse } from 'next/server';
import { AnalyticsService } from '@/lib/analytics-service';
import { ExportAnalyticsService } from '@/lib/export-analytics-service';

export async function GET(
  request: Request,
  { params }: { params: { type: string } }
) {
  try {
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') as 'csv' | 'pdf' | 'json' || 'csv';
    const exportType = params.type;
    
    // Parse filters
    const filters = {
      date_range: searchParams.get('start_date') && searchParams.get('end_date') 
        ? {
            start: new Date(searchParams.get('start_date')!),
            end: new Date(searchParams.get('end_date')!)
          }
        : undefined
    };

    const analyticsService = await AnalyticsService.create();
    let blob: Blob;
    let filename: string;

    switch (exportType) {
      case 'dashboard':
        const metrics = await analyticsService.getDashboardMetrics(filters);
        blob = await ExportAnalyticsService.exportDashboardMetrics(metrics, format === 'pdf' ? 'json' : format);
        filename = `dashboard-metrics-${new Date().toISOString().split('T')[0]}.${format}`;
        break;

      case 'leads':
        const scores = await analyticsService.getLeadSatisfactionScores(filters);
        blob = await ExportAnalyticsService.exportLeadScores(scores, format === 'pdf' ? 'json' : format);
        filename = `lead-satisfaction-${new Date().toISOString().split('T')[0]}.${format}`;
        break;

      case 'coverage':
        const coverage = await analyticsService.getCoverageAnalytics(filters);
        blob = await ExportAnalyticsService.exportCoverageAnalytics(coverage, format === 'pdf' ? 'json' : format);
        filename = `coverage-report-${new Date().toISOString().split('T')[0]}.${format}`;
        break;

      case 'preferences':
        const preferences = await analyticsService.getPreferenceAnalytics(filters);
        blob = await ExportAnalyticsService.exportPreferenceAnalytics(preferences, format === 'pdf' ? 'json' : format);
        filename = `preference-analytics-${new Date().toISOString().split('T')[0]}.${format}`;
        break;

      default:
        return NextResponse.json(
          { error: 'Invalid export type' },
          { status: 400 }
        );
    }

    // For PDF, we would need to implement a PDF generation service
    // For now, we'll return JSON for PDF requests
    if (format === 'pdf') {
      // In a real implementation, you would use a library like puppeteer or react-pdf
      // to generate a proper PDF file
      filename = filename.replace('.pdf', '.json');
    }

    // Convert blob to array buffer
    const arrayBuffer = await blob.arrayBuffer();

    // Return the file
    return new NextResponse(arrayBuffer, {
      headers: {
        'Content-Type': blob.type,
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error('Error in export API:', error);
    return NextResponse.json(
      { error: 'Failed to export data' },
      { status: 500 }
    );
  }
}