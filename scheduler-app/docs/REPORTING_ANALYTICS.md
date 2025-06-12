# Reporting & Analytics Documentation

## Overview

The FireShift reporting and analytics system provides comprehensive insights into scheduling effectiveness, lead satisfaction, and preference patterns. This module was developed by Agent 6 and builds upon the schedule display functionality from Agent 5.

## Features

### 1. Analytics Dashboard (`/reports`)
The main dashboard provides an overview of key metrics:
- **Overall Satisfaction Metrics**: Average satisfaction score, satisfied/unsatisfied lead counts
- **Shift Coverage Statistics**: Coverage percentages, filled/unfilled positions
- **Lead Participation Rates**: Active leads, preference submission rates
- **Visual Charts**: Interactive pie charts and bar graphs using Recharts

### 2. Individual Lead Reports (`/reports/leads`)
Detailed analytics for each shift lead:
- **Satisfaction Scores**: Calculated using the formula:
  - Preferred shift assigned: +2 points
  - Neutral shift assigned: +1 point
  - Not Preferred shift assigned: -1 point
- **Shift History**: Complete assignment history with preference levels
- **Comparative Rankings**: Lead ranking and percentile among all leads
- **Performance Visualization**: Charts showing satisfaction impact by shift

### 3. Coverage Reports (`/reports/coverage`)
Comprehensive shift coverage analysis:
- **Coverage by Shift Type**: Breakdown by Grave, Morning, Noon, Swing shifts
- **Time-based Analysis**: Average coverage by hour of day
- **Hard-to-Fill Shifts**: Identification of shifts with low coverage
- **Most Requested Shifts**: Shifts with high preference scores

### 4. Preference Analytics (`/reports/preferences`)
Deep dive into preference patterns:
- **Most/Least Preferred Shifts**: Ranking by preference scores
- **Conflict Analysis**: Identification of oversubscribed shifts
- **Submission Patterns**: Lead preference distribution analysis
- **Interactive Visualizations**: Scatter plots showing demand vs. availability

### 5. Export Functionality (`/reports/export`)
Export capabilities for all report types:
- **Formats Supported**: CSV, JSON (PDF placeholder)
- **Customizable Date Ranges**: Filter data by time period
- **Report Types**: Dashboard, Leads, Coverage, Preferences
- **Automatic Download**: Browser-based file download

## Technical Implementation

### Architecture

```
src/
├── app/
│   ├── reports/
│   │   ├── page.tsx              # Main dashboard
│   │   ├── leads/
│   │   │   ├── page.tsx          # Lead listing
│   │   │   └── [id]/page.tsx    # Individual lead details
│   │   ├── coverage/page.tsx     # Coverage reports
│   │   ├── preferences/page.tsx  # Preference analytics
│   │   └── export/page.tsx       # Export interface
│   └── api/analytics/
│       ├── dashboard/route.ts    # Dashboard metrics API
│       ├── leads/
│       │   ├── route.ts          # Lead scores API
│       │   └── [id]/route.ts     # Individual lead API
│       ├── coverage/route.ts     # Coverage analytics API
│       ├── preferences/route.ts  # Preference analytics API
│       └── export/[type]/route.ts # Export API
├── lib/
│   ├── analytics-service.ts      # Core analytics calculations
│   ├── analytics-cache.ts        # Caching layer
│   └── export-analytics-service.ts # Export functionality
└── types/
    ├── analytics.ts              # Analytics type definitions
    └── scheduling.ts             # Core scheduling types
```

### Key Components

#### AnalyticsService
The core service handles all metric calculations:
- Satisfaction score computation
- Coverage percentage calculations
- Preference analysis
- Data aggregation from multiple tables

#### Caching Strategy
Implemented in-memory caching to improve performance:
- 5-minute TTL for computed metrics
- Cache key generation based on filters
- Automatic cache invalidation

#### Visualization
Using Recharts for interactive charts:
- Responsive design
- Custom tooltips
- Color-coded indicators
- Mobile optimization

### API Endpoints

1. **GET /api/analytics/dashboard**
   - Returns: DashboardMetrics
   - Query params: start_date, end_date, shift_types

2. **GET /api/analytics/leads**
   - Returns: LeadSatisfactionScore[]
   - Query params: filters for date range and shift types

3. **GET /api/analytics/leads/[id]**
   - Returns: LeadAnalytics
   - Params: lead ID

4. **GET /api/analytics/coverage**
   - Returns: CoverageAnalytics
   - Query params: date and shift filters

5. **GET /api/analytics/preferences**
   - Returns: PreferenceAnalytics
   - Query params: date and shift filters

6. **GET /api/analytics/export/[type]**
   - Returns: File download (CSV/JSON)
   - Params: report type (dashboard, leads, coverage, preferences)

## Performance Optimizations

1. **Caching**: 5-minute cache for expensive calculations
2. **Efficient Queries**: Minimized database calls with proper joins
3. **Client-side Filtering**: Reduced server load for sorting/filtering
4. **Lazy Loading**: Components load data on demand

## Usage Examples

### Viewing Dashboard Metrics
```typescript
// Navigate to /reports
// Metrics load automatically
// Charts update with real-time data
```

### Exporting Lead Reports
```typescript
// Navigate to /reports/export
// Select "Leads Report"
// Choose CSV format
// Set date range
// Click "Export Leads Report"
```

### Analyzing Individual Lead Performance
```typescript
// Navigate to /reports/leads
// Click on a lead name
// View satisfaction history
// Compare with other leads
```

## Future Enhancements

1. **Real-time Updates**: WebSocket integration for live metrics
2. **Advanced Filtering**: More granular filter options
3. **Custom Reports**: User-defined report templates
4. **PDF Generation**: Proper PDF export with formatting
5. **Email Scheduling**: Automated report distribution
6. **Historical Trending**: Time-series analysis
7. **Predictive Analytics**: ML-based preference predictions

## Testing

Run the analytics test script:
```bash
npx tsx src/scripts/test-analytics.ts
```

This will verify:
- Database connections
- Metric calculations
- API endpoints
- Caching functionality

## Troubleshooting

### Common Issues

1. **Empty Reports**: Ensure schedule assignments exist in the database
2. **Slow Loading**: Check cache status and database indexes
3. **Export Failures**: Verify browser download permissions
4. **Chart Rendering**: Ensure Recharts is properly installed

### Debug Mode

Enable debug logging in analytics-service.ts:
```typescript
console.log('Debug: Query results', data);
```

## Dependencies

- **Recharts**: Chart library for visualizations
- **date-fns**: Date manipulation utilities
- **Next.js 15**: Server-side rendering and API routes
- **TypeScript**: Type safety and developer experience

## Summary

The reporting and analytics module provides comprehensive insights into the FireShift scheduling system. With interactive visualizations, detailed metrics, and export capabilities, administrators can effectively monitor and optimize shift assignments for maximum satisfaction and coverage.