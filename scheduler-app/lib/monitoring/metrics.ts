// Metrics collection for monitoring
import { NextRequest } from 'next/server';

// In-memory metrics storage (replace with Prometheus client in production)
const metrics = {
  httpRequestsTotal: new Map<string, number>(),
  httpRequestDuration: new Map<string, number[]>(),
  activeUsers: 0,
  dbQueries: 0,
  dbErrors: 0,
  authAttempts: 0,
  authFailures: 0,
};

export function recordHttpRequest(method: string, path: string, status: number, duration: number) {
  const key = `${method}_${path}_${status}`;
  metrics.httpRequestsTotal.set(key, (metrics.httpRequestsTotal.get(key) || 0) + 1);
  
  const durationKey = `${method}_${path}`;
  if (!metrics.httpRequestDuration.has(durationKey)) {
    metrics.httpRequestDuration.set(durationKey, []);
  }
  metrics.httpRequestDuration.get(durationKey)!.push(duration);
}

export function recordDbQuery(success: boolean) {
  metrics.dbQueries++;
  if (!success) {
    metrics.dbErrors++;
  }
}

export function recordAuthAttempt(success: boolean) {
  metrics.authAttempts++;
  if (!success) {
    metrics.authFailures++;
  }
}

export function setActiveUsers(count: number) {
  metrics.activeUsers = count;
}

export function getMetrics() {
  // Convert to Prometheus format
  const lines: string[] = [];
  
  // HTTP requests
  lines.push('# HELP http_requests_total Total number of HTTP requests');
  lines.push('# TYPE http_requests_total counter');
  metrics.httpRequestsTotal.forEach((value, key) => {
    const [method, path, status] = key.split('_');
    lines.push(`http_requests_total{method="${method}",path="${path}",status="${status}"} ${value}`);
  });
  
  // HTTP request duration
  lines.push('# HELP http_request_duration_seconds HTTP request duration in seconds');
  lines.push('# TYPE http_request_duration_seconds histogram');
  metrics.httpRequestDuration.forEach((durations, key) => {
    const [method, path] = key.split('_');
    const sum = durations.reduce((a, b) => a + b, 0) / 1000; // Convert to seconds
    const count = durations.length;
    lines.push(`http_request_duration_seconds_sum{method="${method}",path="${path}"} ${sum}`);
    lines.push(`http_request_duration_seconds_count{method="${method}",path="${path}"} ${count}`);
  });
  
  // Active users
  lines.push('# HELP active_users_total Number of active users');
  lines.push('# TYPE active_users_total gauge');
  lines.push(`active_users_total ${metrics.activeUsers}`);
  
  // Database metrics
  lines.push('# HELP db_queries_total Total number of database queries');
  lines.push('# TYPE db_queries_total counter');
  lines.push(`db_queries_total ${metrics.dbQueries}`);
  
  lines.push('# HELP db_errors_total Total number of database errors');
  lines.push('# TYPE db_errors_total counter');
  lines.push(`db_errors_total ${metrics.dbErrors}`);
  
  // Auth metrics
  lines.push('# HELP auth_attempts_total Total number of authentication attempts');
  lines.push('# TYPE auth_attempts_total counter');
  lines.push(`auth_attempts_total ${metrics.authAttempts}`);
  
  lines.push('# HELP auth_failures_total Total number of authentication failures');
  lines.push('# TYPE auth_failures_total counter');
  lines.push(`auth_failures_total ${metrics.authFailures}`);
  
  return lines.join('\n');
}

// Middleware to track metrics
export function metricsMiddleware(request: NextRequest) {
  const start = Date.now();
  
  // Track request
  request.headers.set('x-request-start', start.toString());
  
  return request;
}