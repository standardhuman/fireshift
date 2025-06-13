/**
 * POST /api/schedule/optimize
 * 
 * Optimizes existing schedules using genetic algorithm.
 * Takes a current schedule and attempts to improve it through iterative optimization.
 * Returns the improved schedule along with performance metrics comparing the original and optimized versions.
 */

import { NextRequest, NextResponse } from 'next/server';
import { SchedulingService } from '../../../../lib/scheduling/api/SchedulingService';
import { validateOptimizeScheduleRequest } from '../../../../lib/scheduling/api/validation';

const schedulingService = new SchedulingService();

export async function POST(request: NextRequest) {
  try {
    // Parse request body
    const body = await request.json();
    
    // Validate the request
    const validation = validateOptimizeScheduleRequest(body);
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

    const { currentSchedule, request: schedulingRequest, options } = validation.data;

    // Set default options for optimization (force genetic algorithm)
    const optimizationOptions = {
      algorithm: 'genetic' as const,
      maxIterations: 100,
      timeoutMs: 30000, // 30 seconds timeout
      ...options
    };

    // Optimize the schedule
    const result = await schedulingService.optimizeSchedule(
      currentSchedule,
      schedulingRequest,
      optimizationOptions
    );

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error
        },
        { status: 422 } // Unprocessable Entity
      );
    }

    // Return optimization results
    return NextResponse.json(
      {
        success: true,
        data: result.data
      },
      { status: 200 }
    );

  } catch (error) {
    console.error('Error in schedule optimization endpoint:', error);
    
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
      message: 'This endpoint only supports POST requests for schedule optimization'
    },
    { status: 405 }
  );
}

export async function PUT() {
  return NextResponse.json(
    {
      success: false,
      error: 'Method not allowed',
      message: 'This endpoint only supports POST requests for schedule optimization'
    },
    { status: 405 }
  );
}

export async function DELETE() {
  return NextResponse.json(
    {
      success: false,
      error: 'Method not allowed',
      message: 'This endpoint only supports POST requests for schedule optimization'
    },
    { status: 405 }
  );
}