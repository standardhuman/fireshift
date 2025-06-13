# FireShift API Contracts

## Overview

This document defines all API endpoints, their request/response formats, and validation rules.

## Base Configuration

- **Base URL**: `http://localhost:3000/api` (development)
- **Authentication**: JWT token in HTTP-only cookie
- **Content-Type**: `application/json`
- **Response Format**: JSON

## Authentication Endpoints

### POST /api/auth/register
Register a new user account.

**Request Body:**
```typescript
{
  email: string;      // Valid email format
  password: string;   // Minimum 6 characters
  name: string;       // User's display name
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  user?: {
    id: string;
    email: string;
    name: string;
    role: "USER" | "ADMIN";
  };
}
```

**Status Codes:**
- 201: User created successfully
- 400: Validation error or email already exists
- 500: Server error

### POST /api/auth/login
Authenticate user and create session.

**Request Body:**
```typescript
{
  email: string;
  password: string;
}
```

**Response:**
```typescript
{
  success: boolean;
  user?: {
    id: string;
    email: string;
    name: string;
    role: "USER" | "ADMIN";
  };
  error?: string;
}
```

**Status Codes:**
- 200: Login successful
- 401: Invalid credentials
- 500: Server error

### POST /api/auth/logout
End user session.

**Response:**
```typescript
{
  success: boolean;
}
```

### GET /api/auth/session
Get current user session.

**Response:**
```typescript
{
  user: {
    id: string;
    email: string;
    name: string;
    role: "USER" | "ADMIN";
  } | null;
}
```

## Shift Endpoints

### GET /api/shifts
Get all shifts with optional filters.

**Query Parameters:**
- `start_date`: ISO date string
- `end_date`: ISO date string
- `shift_type`: GRAVE | MORNING | NOON | SWING

**Response:**
```typescript
{
  shifts: Array<{
    id: string;
    shift_type: string;
    start_time: string;  // ISO datetime
    end_time: string;    // ISO datetime
    positions_available: number;
    notes?: string;
    assignments: Array<{
      id: string;
      lead: {
        id: string;
        name: string;
      };
      position: string;
    }>;
  }>;
}
```

## Preference Endpoints

### GET /api/preferences
Get user's shift preferences.

**Response:**
```typescript
{
  preferences: Array<{
    id: string;
    shift_id: string;
    preference_level: "PREFERRED" | "AVAILABLE" | "UNAVAILABLE";
    created_at: string;
    updated_at: string;
  }>;
}
```

### POST /api/preferences
Update user's preferences.

**Request Body:**
```typescript
{
  preferences: Array<{
    shift_id: string;
    preference_level: "PREFERRED" | "AVAILABLE" | "UNAVAILABLE";
  }>;
}
```

**Response:**
```typescript
{
  success: boolean;
  updated: number;
  message: string;
}
```

## Scheduling Endpoints

### POST /api/schedule/generate
Generate an optimized schedule using AI algorithms.

**Request Body:**
```typescript
{
  request: {
    shifts: Array<{
      id: string;
      teamId: string;
      timeRange: {
        start: string;  // ISO datetime
        end: string;    // ISO datetime
      };
      requiredLeads: number;
      priority?: number;  // 1-5, higher is more important
    }>;
    leads: Array<{
      id: string;
      name: string;
      email: string;
      teamIds: string[];
      experience?: number;
      skills?: string[];
      maxShiftsPerWeek?: number;
      minRestHoursBetweenShifts?: number;
    }>;
    preferences?: Array<{
      leadId: string;
      shiftId: string;
      weight: number;  // -1 to 1
      isAvailable: boolean;
    }>;
    availabilities?: Array<{
      leadId: string;
      timeRange: {
        start: string;
        end: string;
      };
      isAvailable: boolean;
    }>;
    startDate: string;  // ISO date
    endDate: string;    // ISO date
  };
  options?: {
    algorithm?: "greedy" | "genetic" | "hybrid";
    maxIterations?: number;      // Default: 1000
    timeoutMs?: number;          // Default: 30000
    populationSize?: number;     // For genetic algorithm
    mutationRate?: number;       // For genetic algorithm
    optimizationGoals?: Array<{
      type: "coverage" | "preference" | "fairness" | "efficiency";
      weight: number;  // 0-1
    }>;
    constraints?: Array<{
      type: string;
      enabled: boolean;
      options?: Record<string, any>;
    }>;
  };
}
```

**Response:**
```typescript
{
  success: boolean;
  data?: {
    schedule: {
      assignments: Array<{
        shiftId: string;
        leadId: string;
        confidence: number;  // 0-1
      }>;
      fitness?: number;      // Overall quality score
      metrics: {
        coverageRate: number;       // 0-1
        preferenceScore: number;    // 0-1
        workloadBalance: number;    // 0-1
        constraintViolations: number;
      };
    };
    warnings?: string[];
    suggestions?: string[];
    executionTime?: number;  // milliseconds
  };
  error?: string;
}
```

**Status Codes:**
- 200: Schedule generated successfully
- 400: Invalid request parameters
- 408: Timeout reached
- 500: Server error

### POST /api/schedule/validate
Validate an existing schedule against constraints.

**Request Body:**
```typescript
{
  schedule: Array<{
    shiftId: string;
    leadId: string;
  }>;
  constraints?: Array<{
    type: "coverage" | "availability" | "shiftLimit" | "fairness";
    enabled: boolean;
    options?: Record<string, any>;
  }>;
}
```

**Response:**
```typescript
{
  success: boolean;
  data?: {
    isValid: boolean;
    overallScore: number;  // 0-1
    violations: Array<{
      type: string;
      severity: "low" | "medium" | "high" | "critical";
      message: string;
      affectedShifts?: string[];
      affectedLeads?: string[];
      suggestions?: string[];
    }>;
    metrics: {
      coverageRate: number;
      preferenceScore: number;
      workloadBalance: number;
      fairnessScore: number;
    };
    suggestions: string[];
  };
  error?: string;
}
```

### POST /api/schedule/optimize
Optimize an existing schedule.

**Request Body:**
```typescript
{
  currentSchedule: Array<{
    shiftId: string;
    leadId: string;
  }>;
  optimizationGoals?: Array<{
    type: "coverage" | "preference" | "fairness" | "efficiency";
    weight: number;  // 0-1
  }>;
  constraints?: Array<{
    type: string;
    enabled: boolean;
    options?: Record<string, any>;
  }>;
  maxIterations?: number;
  timeoutMs?: number;
}
```

**Response:**
```typescript
{
  success: boolean;
  data?: {
    optimizedSchedule: Array<{
      shiftId: string;
      leadId: string;
      changed: boolean;  // Was this assignment changed?
    }>;
    improvements: {
      before: {
        fitness: number;
        metrics: Record<string, number>;
      };
      after: {
        fitness: number;
        metrics: Record<string, number>;
      };
      percentImprovement: number;
    };
    suggestions: string[];
    executionTime: number;
  };
  error?: string;
}
```

## Error Responses

All endpoints may return error responses in this format:

```typescript
{
  success: false;
  error: string;
  details?: {
    field?: string;
    code?: string;
    message?: string;
  };
}
```

## Rate Limiting

Currently not implemented, but planned:
- Authentication endpoints: 5 requests per minute
- Data endpoints: 60 requests per minute
- Scheduling endpoints: 10 requests per minute

## Webhook Events (Future)

Planned webhook events for external integrations:
- `schedule.generated`
- `schedule.updated`
- `schedule.published`
- `shift.assigned`
- `shift.unassigned`

## Best Practices

1. **Always check response status** before processing data
2. **Handle timeout errors** for scheduling endpoints
3. **Implement retry logic** with exponential backoff
4. **Cache schedule results** when appropriate
5. **Validate inputs** on client side first

## Testing

Use these test endpoints in development:
- `GET /api/health` - Check API status
- `GET /api/test/auth` - Test authentication
- `POST /api/test/reset` - Reset test data

---

*For implementation examples, see the test files in `/tests/integration/api/`*