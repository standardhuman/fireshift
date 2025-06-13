/**
 * Test helper utilities for scheduling system tests
 */

import {
  ScheduleCandidate,
  SchedulingContext,
  SchedulingRequest,
  SchedulingOptions,
  Lead,
  Shift,
  LeadPreference,
  ScheduleAssignment,
  ScheduleMetrics,
  ValidationResult,
} from '../../lib/scheduling/types/scheduling.types';
import { TestDataGenerator } from '../fixtures/test-data-generator';

export class TestHelpers {
  /**
   * Create a minimal valid scheduling context
   */
  static createTestContext(
    request?: Partial<SchedulingRequest>,
    options?: Partial<SchedulingOptions>
  ): SchedulingContext {
    const defaultRequest = TestDataGenerator.generateSchedulingRequest({
      numLeads: 5,
      numShifts: 8,
      availabilityRate: 0.8,
    });

    const defaultOptions = TestDataGenerator.generateSchedulingOptions('greedy');

    const finalRequest = { ...defaultRequest, ...request };
    const finalOptions = { ...defaultOptions, ...options };

    // Build context maps
    const leadAvailabilityMap = new Map();
    finalRequest.preferences.forEach(pref => {
      if (!leadAvailabilityMap.has(pref.leadId)) {
        leadAvailabilityMap.set(pref.leadId, new Map());
      }
      leadAvailabilityMap.get(pref.leadId).set(pref.shiftId, pref.isAvailable);
    });

    const leadPreferenceMap = new Map();
    finalRequest.preferences.forEach(pref => {
      if (!leadPreferenceMap.has(pref.leadId)) {
        leadPreferenceMap.set(pref.leadId, new Map());
      }
      leadPreferenceMap.get(pref.leadId).set(pref.shiftId, pref.preference);
    });

    const shiftRequirementsMap = new Map();
    finalRequest.shifts.forEach(shift => {
      shiftRequirementsMap.set(shift.id, shift);
    });

    const leadProfileMap = new Map();
    finalRequest.leads.forEach(lead => {
      leadProfileMap.set(lead.id, lead);
    });

    return {
      request: finalRequest,
      options: finalOptions,
      leadAvailabilityMap,
      leadPreferenceMap,
      shiftRequirementsMap,
      leadProfileMap,
    };
  }

  /**
   * Create a test schedule candidate
   */
  static createTestSchedule(
    assignments?: ScheduleAssignment[],
    metrics?: Partial<ScheduleMetrics>
  ): ScheduleCandidate {
    const defaultAssignments: ScheduleAssignment[] = assignments || [
      { shiftId: 'shift-1', leadId: 'lead-1', confidence: 0.8 },
      { shiftId: 'shift-2', leadId: 'lead-2', confidence: 0.7 },
      { shiftId: 'shift-3', leadId: 'lead-1', confidence: 0.9 },
    ];

    const defaultMetrics: ScheduleMetrics = {
      coverageRate: 0.8,
      preferenceScore: 0.7,
      workloadBalance: 0.6,
      constraintViolations: 1,
      ...metrics,
    };

    const fitness = this.calculateTestFitness(defaultMetrics);

    return {
      assignments: defaultAssignments,
      fitness,
      metrics: defaultMetrics,
    };
  }

  /**
   * Calculate a simple fitness score for testing
   */
  static calculateTestFitness(metrics: ScheduleMetrics): number {
    return (
      metrics.coverageRate * 0.4 +
      metrics.preferenceScore * 0.3 +
      metrics.workloadBalance * 0.2 +
      Math.max(0, 1 - metrics.constraintViolations / 10) * 0.1
    );
  }

  /**
   * Validate a schedule candidate structure
   */
  static validateScheduleStructure(schedule: ScheduleCandidate): ValidationResult {
    const errors = [];
    const warnings = [];

    if (!schedule) {
      errors.push({ field: 'schedule', message: 'Schedule is null or undefined', severity: 'error' as const });
      return { isValid: false, errors, warnings };
    }

    if (!Array.isArray(schedule.assignments)) {
      errors.push({ field: 'assignments', message: 'Assignments must be an array', severity: 'error' as const });
    }

    if (typeof schedule.fitness !== 'number') {
      errors.push({ field: 'fitness', message: 'Fitness must be a number', severity: 'error' as const });
    }

    if (!schedule.metrics) {
      errors.push({ field: 'metrics', message: 'Metrics are required', severity: 'error' as const });
    } else {
      if (typeof schedule.metrics.coverageRate !== 'number') {
        errors.push({ field: 'metrics.coverageRate', message: 'Coverage rate must be a number', severity: 'error' as const });
      }
      if (typeof schedule.metrics.preferenceScore !== 'number') {
        errors.push({ field: 'metrics.preferenceScore', message: 'Preference score must be a number', severity: 'error' as const });
      }
      if (typeof schedule.metrics.workloadBalance !== 'number') {
        errors.push({ field: 'metrics.workloadBalance', message: 'Workload balance must be a number', severity: 'error' as const });
      }

      // Check for valid ranges
      if (schedule.metrics.coverageRate < 0 || schedule.metrics.coverageRate > 1) {
        warnings.push({ field: 'metrics.coverageRate', message: 'Coverage rate should be between 0 and 1', severity: 'warning' as const });
      }
      if (schedule.metrics.preferenceScore < 0 || schedule.metrics.preferenceScore > 1) {
        warnings.push({ field: 'metrics.preferenceScore', message: 'Preference score should be between 0 and 1', severity: 'warning' as const });
      }
    }

    // Validate assignments
    if (schedule.assignments) {
      schedule.assignments.forEach((assignment, index) => {
        if (!assignment.shiftId) {
          errors.push({ field: `assignments[${index}].shiftId`, message: 'Shift ID is required', severity: 'error' as const });
        }
        if (!assignment.leadId) {
          errors.push({ field: `assignments[${index}].leadId`, message: 'Lead ID is required', severity: 'error' as const });
        }
        if (typeof assignment.confidence !== 'number' || assignment.confidence < 0 || assignment.confidence > 1) {
          warnings.push({ field: `assignments[${index}].confidence`, message: 'Confidence should be a number between 0 and 1', severity: 'warning' as const });
        }
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Check for common scheduling issues
   */
  static analyzeSchedule(schedule: ScheduleCandidate, context: SchedulingContext): {
    duplicateAssignments: ScheduleAssignment[];
    overworkedLeads: string[];
    uncoveredShifts: string[];
    lowConfidenceAssignments: ScheduleAssignment[];
  } {
    const duplicateAssignments: ScheduleAssignment[] = [];
    const overworkedLeads: string[] = [];
    const uncoveredShifts: string[] = [];
    const lowConfidenceAssignments: ScheduleAssignment[] = [];

    // Check for duplicate assignments (same lead, same shift)
    const assignmentKeys = new Set<string>();
    for (const assignment of schedule.assignments) {
      const key = `${assignment.leadId}-${assignment.shiftId}`;
      if (assignmentKeys.has(key)) {
        duplicateAssignments.push(assignment);
      }
      assignmentKeys.add(key);
    }

    // Check for overworked leads
    const leadWorkload = new Map<string, number>();
    for (const assignment of schedule.assignments) {
      const current = leadWorkload.get(assignment.leadId) || 0;
      leadWorkload.set(assignment.leadId, current + 1);
    }

    for (const [leadId, workload] of leadWorkload.entries()) {
      const lead = context.leadProfileMap.get(leadId);
      if (lead && workload > lead.maxShiftsPerWeek) {
        overworkedLeads.push(leadId);
      }
    }

    // Check for uncovered shifts
    const assignedShifts = new Set(schedule.assignments.map(a => a.shiftId));
    for (const shift of context.request.shifts) {
      const assignments = schedule.assignments.filter(a => a.shiftId === shift.id);
      if (assignments.length < shift.requiredLeads) {
        uncoveredShifts.push(shift.id);
      }
    }

    // Check for low confidence assignments
    for (const assignment of schedule.assignments) {
      if (assignment.confidence < 0.5) {
        lowConfidenceAssignments.push(assignment);
      }
    }

    return {
      duplicateAssignments,
      overworkedLeads,
      uncoveredShifts,
      lowConfidenceAssignments,
    };
  }

  /**
   * Create a mock fetch response for API testing
   */
  static createMockResponse(data: any, status = 200): Response {
    return new Response(JSON.stringify(data), {
      status,
      headers: { 'Content-Type': 'application/json' },
    });
  }

  /**
   * Wait for async operations to complete
   */
  static async waitFor(
    condition: () => boolean | Promise<boolean>,
    timeout = 5000,
    interval = 100
  ): Promise<void> {
    const start = Date.now();
    
    while (Date.now() - start < timeout) {
      const result = await condition();
      if (result) {
        return;
      }
      await new Promise(resolve => setTimeout(resolve, interval));
    }
    
    throw new Error(`Condition not met within ${timeout}ms`);
  }

  /**
   * Deep clone an object for test isolation
   */
  static deepClone<T>(obj: T): T {
    return JSON.parse(JSON.stringify(obj));
  }

  /**
   * Generate a date range for testing
   */
  static generateDateRange(
    startOffset = 0,
    durationDays = 7
  ): { start: Date; end: Date } {
    const now = new Date();
    const start = new Date(now.getTime() + startOffset * 24 * 60 * 60 * 1000);
    const end = new Date(start.getTime() + durationDays * 24 * 60 * 60 * 1000);
    
    return { start, end };
  }

  /**
   * Create a time range for testing
   */
  static createTimeRange(
    startHour: number,
    durationHours: number,
    baseDate?: Date
  ): { start: Date; end: Date } {
    const base = baseDate || new Date();
    const start = new Date(base);
    start.setHours(startHour, 0, 0, 0);
    
    const end = new Date(start.getTime() + durationHours * 60 * 60 * 1000);
    
    return { start, end };
  }

  /**
   * Assert that two metrics are approximately equal
   */
  static assertMetricsApproxEqual(
    actual: ScheduleMetrics,
    expected: ScheduleMetrics,
    tolerance = 0.01
  ): void {
    expect(Math.abs(actual.coverageRate - expected.coverageRate)).toBeLessThan(tolerance);
    expect(Math.abs(actual.preferenceScore - expected.preferenceScore)).toBeLessThan(tolerance);
    expect(Math.abs(actual.workloadBalance - expected.workloadBalance)).toBeLessThan(tolerance);
    expect(actual.constraintViolations).toBe(expected.constraintViolations);
  }

  /**
   * Generate performance benchmark data
   */
  static generateBenchmarkData(sizes: number[]): Array<{
    size: number;
    request: SchedulingRequest;
    options: SchedulingOptions;
  }> {
    return sizes.map(size => ({
      size,
      request: TestDataGenerator.generateSchedulingRequest({
        numLeads: Math.floor(size * 0.6),
        numShifts: size,
        availabilityRate: 0.7,
      }),
      options: TestDataGenerator.generateSchedulingOptions('greedy'),
    }));
  }
}

// Custom Jest matchers for scheduling tests
export const SchedulingMatchers = {
  toBeValidSchedule: (received: any) => {
    const validation = TestHelpers.validateScheduleStructure(received);
    return {
      message: () => validation.errors.map(e => e.message).join(', '),
      pass: validation.isValid,
    };
  },
  
  toHaveMetricsInRange: (received: ScheduleMetrics, ranges: Partial<ScheduleMetrics>) => {
    const failures: string[] = [];
    
    if (ranges.coverageRate !== undefined && received.coverageRate < ranges.coverageRate) {
      failures.push(`Coverage rate ${received.coverageRate} below expected ${ranges.coverageRate}`);
    }
    if (ranges.preferenceScore !== undefined && received.preferenceScore < ranges.preferenceScore) {
      failures.push(`Preference score ${received.preferenceScore} below expected ${ranges.preferenceScore}`);
    }
    if (ranges.workloadBalance !== undefined && received.workloadBalance < ranges.workloadBalance) {
      failures.push(`Workload balance ${received.workloadBalance} below expected ${ranges.workloadBalance}`);
    }
    
    return {
      message: () => failures.join(', '),
      pass: failures.length === 0,
    };
  },
};