import { NextResponse } from 'next/server';
import { getMetrics } from '@/lib/monitoring/metrics';

export async function GET() {
  // Return metrics in Prometheus format
  const metrics = getMetrics();
  
  return new NextResponse(metrics, {
    headers: {
      'Content-Type': 'text/plain; version=0.0.4',
    },
  });
}