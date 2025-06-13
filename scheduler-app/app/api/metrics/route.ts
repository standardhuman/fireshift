import { NextResponse } from 'next/server';

export async function GET() {
  // Return basic metrics in Prometheus format
  const metrics = `# HELP scheduler_app_info Basic application information
# TYPE scheduler_app_info gauge
scheduler_app_info{version="0.1.0"} 1

# HELP scheduler_requests_total Total number of scheduling requests
# TYPE scheduler_requests_total counter
scheduler_requests_total{method="generate"} 0
scheduler_requests_total{method="validate"} 0
scheduler_requests_total{method="optimize"} 0

# HELP scheduler_response_time_seconds Response time for scheduling operations
# TYPE scheduler_response_time_seconds histogram
scheduler_response_time_seconds_bucket{method="generate",le="0.1"} 0
scheduler_response_time_seconds_bucket{method="generate",le="1.0"} 0
scheduler_response_time_seconds_bucket{method="generate",le="5.0"} 0
scheduler_response_time_seconds_bucket{method="generate",le="10.0"} 0
scheduler_response_time_seconds_bucket{method="generate",le="+Inf"} 0
`;
  
  return new NextResponse(metrics, {
    headers: {
      'Content-Type': 'text/plain; version=0.0.4',
    },
  });
}