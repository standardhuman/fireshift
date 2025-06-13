/**
 * POST /api/schedule/validate
 * 
 * Validates existing schedules against defined constraints.
 * Checks for constraint violations and returns detailed feedback.
 * Provides suggestions for schedule improvements.
 */

import { NextRequest, NextResponse } from 'next/server';
import { SchedulingService } from '../../../../lib/scheduling/api/SchedulingService';
import { validateValidateScheduleRequest } from '../../../../lib/scheduling/api/validation';

const schedulingService = new SchedulingService();

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    
    // Validate the request
    const validation = validateValidateScheduleRequest(body);
    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          error: 'Invalid request format',
          details: validation.error
        },
        { status: 400 }
      );
    }

    const { schedule, context } = validation.data;

    // Validate the schedule
    const result = await schedulingService.validateSchedule(schedule, context);

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error
        },
        { status: 422 } // Unprocessable Entity
      );
    }

    // Return validation results
    return NextResponse.json(
      {
        success: true,
        data: result.data
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error in schedule validation endpoint:', error);
    
    return NextResponse.json(
      {
        success: false,
        error: 'Internal server error',
        details: process.env.NODE_ENV === 'development' 
          ? (error instanceof Error ? error.message : 'Unknown error')
          : undefined
      },
      { status: 500 }
    );
  }
}

// Handle unsupported methods
export async function GET() {
  return NextResponse.json(
    {
      success: false,
      error: 'Method not allowed',
      message: 'This endpoint only supports POST requests for schedule validation'
    },
    { status: 405 }
  );
}

export async function PUT() {
  return NextResponse.json(
    {
      success: false,
      error: 'Method not allowed',
      message: 'This endpoint only supports POST requests for schedule validation'
    },
    { status: 405 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    {
      success: false,
      error: 'Method not allowed',
      message: 'This endpoint only supports POST requests for schedule validation'
    },
    { status: 405 }
  );
}