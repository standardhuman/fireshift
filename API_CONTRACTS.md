# API Contracts Documentation

This document defines the API contracts for the FireShift application to ensure smooth coordination between different developer agents and system components.

## Table of Contents
- [Authentication](#authentication)
- [Shifts Management](#shifts-management)
- [Preferences](#preferences)
- [Analytics](#analytics)
- [Common Patterns](#common-patterns)
- [Error Handling](#error-handling)

## Authentication

### POST /api/auth/login
**Description**: Authenticate user and create session

**Request Body**:
```json
{
  "email": "string",
  "password": "string"
}
```

**Response** (200 OK):
```json
{
  "user": {
    "id": "string",
    "email": "string",
    "name": "string",
    "isAdmin": "boolean"
  },
  "token": "string"
}
```

**Error Responses**:
- 401: Invalid credentials
- 400: Missing required fields

### POST /api/auth/logout
**Description**: Destroy user session

**Response** (200 OK):
```json
{
  "message": "Logged out successfully"
}
```

### POST /api/auth/register
**Description**: Register new user

**Request Body**:
```json
{
  "email": "string",
  "password": "string",
  "name": "string",
  "fullName": "string"
}
```

**Response** (201 Created):
```json
{
  "user": {
    "id": "string",
    "email": "string",
    "name": "string"
  }
}
```

**Error Responses**:
- 409: Email already exists
- 400: Validation errors

### GET /api/auth/session
**Description**: Get current user session

**Response** (200 OK):
```json
{
  "user": {
    "id": "string",
    "email": "string",
    "name": "string",
    "isAdmin": "boolean"
  }
}
```

**Error Response**:
- 401: Not authenticated

## Shifts Management

### GET /api/shifts
**Description**: Get all shifts with schedules and preferences

**Headers**:
- Authorization: Required (session cookie)

**Query Parameters**:
- `start_date`: ISO date string (optional)
- `end_date`: ISO date string (optional)
- `shift_types`: Comma-separated list (optional)

**Response** (200 OK):
```json
{
  "shifts": [
    {
      "id": "string",
      "date": "ISO date string",
      "shiftTime": "string",
      "shiftType": "string",
      "requiredPositions": "number",
      "schedules": [
        {
          "id": "string",
          "userId": "string",
          "userName": "string"
        }
      ],
      "preferences": [
        {
          "userId": "string",
          "userName": "string",
          "preferenceType": "preferred|available|unavailable"
        }
      ]
    }
  ]
}
```

## Preferences

### GET /api/preferences
**Description**: Get user's shift preferences

**Headers**:
- Authorization: Required

**Response** (200 OK):
```json
{
  "preferences": [
    {
      "id": "string",
      "shiftId": "string",
      "preferenceType": "preferred|available|unavailable",
      "shift": {
        "date": "ISO date string",
        "shiftTime": "string",
        "shiftType": "string"
      }
    }
  ]
}
```

### POST /api/preferences
**Description**: Save or update user preferences

**Headers**:
- Authorization: Required

**Request Body**:
```json
{
  "preferences": [
    {
      "shiftId": "string",
      "preferenceType": "preferred|available|unavailable"
    }
  ]
}
```

**Response** (200 OK):
```json
{
  "message": "Preferences saved successfully",
  "count": "number"
}
```

## Analytics

### GET /api/analytics/dashboard
**Description**: Get dashboard metrics

**Headers**:
- Authorization: Required (Admin only)

**Query Parameters**:
- `start_date`: ISO date string (optional)
- `end_date`: ISO date string (optional)

**Response** (200 OK):
```json
{
  "metrics": {
    "totalShifts": "number",
    "filledShifts": "number",
    "coverageRate": "number",
    "uniqueLeads": "number",
    "averageShiftsPerLead": "number",
    "preferenceSatisfactionRate": "number"
  },
  "trends": {
    "daily": [
      {
        "date": "ISO date string",
        "coverage": "number",
        "shifts": "number"
      }
    ]
  }
}
```

### GET /api/analytics/coverage
**Description**: Get coverage analytics

**Headers**:
- Authorization: Required (Admin only)

**Query Parameters**:
- `start_date`: ISO date string (optional)
- `end_date`: ISO date string (optional)
- `shift_types`: Comma-separated list (optional)
- `coverage_status`: full|partial|empty (optional)

**Response** (200 OK):
```json
{
  "coverage": [
    {
      "date": "ISO date string",
      "shiftType": "string",
      "shiftTime": "string",
      "required": "number",
      "filled": "number",
      "coverageRate": "number",
      "status": "full|partial|empty"
    }
  ]
}
```

### GET /api/analytics/leads
**Description**: Get lead satisfaction scores

**Headers**:
- Authorization: Required (Admin only)

**Response** (200 OK):
```json
{
  "leads": [
    {
      "id": "string",
      "name": "string",
      "email": "string",
      "metrics": {
        "totalShifts": "number",
        "preferredShifts": "number",
        "satisfactionScore": "number"
      }
    }
  ]
}
```

### GET /api/analytics/leads/[id]
**Description**: Get individual lead analytics

**Headers**:
- Authorization: Required (Admin only)

**Response** (200 OK):
```json
{
  "lead": {
    "id": "string",
    "name": "string",
    "email": "string"
  },
  "metrics": {
    "totalShifts": "number",
    "preferredShifts": "number",
    "availableShifts": "number",
    "satisfactionScore": "number"
  },
  "history": [
    {
      "date": "ISO date string",
      "shiftType": "string",
      "preferenceType": "string",
      "wasScheduled": "boolean"
    }
  ]
}
```

### GET /api/analytics/preferences
**Description**: Get preference analytics

**Headers**:
- Authorization: Required (Admin only)

**Response** (200 OK):
```json
{
  "summary": {
    "totalSubmissions": "number",
    "uniqueUsers": "number",
    "averagePreferencesPerUser": "number"
  },
  "byShiftType": [
    {
      "shiftType": "string",
      "preferred": "number",
      "available": "number",
      "unavailable": "number"
    }
  ]
}
```

### GET /api/analytics/export/[type]
**Description**: Export analytics data

**Headers**:
- Authorization: Required (Admin only)

**URL Parameters**:
- `type`: dashboard|leads|coverage|preferences

**Query Parameters**:
- `format`: csv|pdf|json (default: csv)
- Additional filters based on type

**Response**: 
- CSV: text/csv content
- PDF: application/pdf content
- JSON: application/json content

## Common Patterns

### Authentication
All protected endpoints require authentication via session cookie:
- Cookie name: `fireshift-session`
- Session validation performed by middleware
- 401 response if not authenticated
- 403 response if insufficient permissions

### Date Filtering
Many endpoints support date range filtering:
```
?start_date=2024-01-01&end_date=2024-01-31
```

### Pagination
Large result sets support pagination (not yet implemented):
```
?page=1&limit=50
```

### Response Format
All successful responses follow this pattern:
```json
{
  "data": {},
  "meta": {
    "timestamp": "ISO string",
    "version": "1.0"
  }
}
```

## Error Handling

### Standard Error Response
```json
{
  "error": {
    "code": "ERROR_CODE",
    "message": "Human readable message",
    "details": {}
  }
}
```

### Common Error Codes
- `UNAUTHORIZED`: Authentication required
- `FORBIDDEN`: Insufficient permissions
- `NOT_FOUND`: Resource not found
- `VALIDATION_ERROR`: Input validation failed
- `CONFLICT`: Resource conflict (e.g., duplicate)
- `INTERNAL_ERROR`: Server error

### HTTP Status Codes
- 200: Success
- 201: Created
- 400: Bad Request
- 401: Unauthorized
- 403: Forbidden
- 404: Not Found
- 409: Conflict
- 500: Internal Server Error

## Agent Coordination Notes

### Dependencies
1. **Auth System** (Agent 2) must be completed before other agents can test protected endpoints
2. **Database Schema** (Agent 1) defines all models used by API endpoints
3. **Preference System** (Agent 3) provides `/api/preferences` endpoints
4. **Scheduling Engine** (Agent 4) consumes preference data
5. **Analytics** (Agent 6) depends on data from all other systems

### Integration Points
- All agents should use the common authentication middleware
- Date/time handling should use UTC internally, convert for display
- All database operations should use Prisma ORM
- Error handling should follow the standard format
- API responses should include appropriate CORS headers

### Testing Requirements
- Each agent should provide integration tests for their endpoints
- Mock data should be consistent across agents
- Test database should be separate from development
- API documentation should be kept up-to-date

## Version History
- v1.0.0 (2024-01-XX): Initial API contract definition