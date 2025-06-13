/**
 * POST /api/schedule/generate
 * 
 * Generates new schedules based on provided shifts, leads, preferences, and constraints.
 * Accepts date range, scheduling options, and constraints as input.
 * Returns generated schedule with performance metrics and alternative options.
 */

import { NextRequest, NextResponse } from 'next/server';
import { SchedulingService } from '../../../../lib/scheduling/api/SchedulingService';
import { validateGenerateScheduleRequest } from '../../../../lib/scheduling/api/validation';

const schedulingService = new SchedulingService();

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    
    // Validate the request
    const validation = validateGenerateScheduleRequest(body);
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

    const { request: schedulingRequest, options } = validation.data;

    // Set default options if not provided
    const schedulingOptions = options || { algorithm: 'greedy' };

    // Generate the schedule
    const result = await schedulingService.generateSchedule(
      schedulingRequest,
      schedulingOptions
    );

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          errors: result.errors
        },
        { status: 422 } // Unprocessable Entity - validation passed but business logic failed
      );
    }

    // Return successful response
    return NextResponse.json(
      {
        success: true,
        data: result.data
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error in schedule generation endpoint:', error);
    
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
      message: 'This endpoint only supports POST requests'
    },
    { status: 405 }
  );
}

export async function PUT() {
  return NextResponse.json(
    {
      success: false,
      error: 'Method not allowed',
      message: 'This endpoint only supports POST requests'
    },
    { status: 405 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    {
      success: false,
      error: 'Method not allowed',
      message: 'This endpoint only supports POST requests'
    },
    { status: 405 }
  );
}