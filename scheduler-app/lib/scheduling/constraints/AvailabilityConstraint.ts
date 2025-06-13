/**
 * Availability Constraint - Ensures leads are only scheduled when available
 */

import { 
  Constraint, 
  ConstraintType, 
  ConstraintValidationResult, 
  ConstraintViolation 
} from './base/Constraint';
import { 
  ScheduleCandidate, 
  SchedulingContext, 
  ShiftID, 
  LeadID,
  TimeRange
} from '../types/scheduling.types';

export interface AvailabilityConstraintOptions {
  strictAvailability?: boolean;     // If true, treat all unavailability as hard constraint
  preferenceThreshold?: number;     // Min preference level to consider "available" (1-5)
  unavailabilityPenalty?: number;   // Cost for scheduling unavailable leads
  lowPreferencePenalty?: number;    // Cost for scheduling during low-preference times
}

export class AvailabilityConstraint extends Constraint {
  private readonly options: AvailabilityConstraintOptions;

  constructor(
    type: ConstraintType = ConstraintType.HARD,
    weight: number = 1.0,
    options: AvailabilityConstraintOptions = {}
  ) {
    super('Availability Constraint', type, weight);
    this.options = {
      strictAvailability: true,
      preferenceThreshold: 2,
      unavailabilityPenalty: 15.0,
      lowPreferencePenalty: 5.0,
      ...options
    };
  }

  validate(
    schedule: ScheduleCandidate,
    context: SchedulingContext
  ): ConstraintValidationResult {
    const violations: ConstraintViolation[] = [];

    // Check each assignment for availability violations
    for (const assignment of schedule.assignments) {
      const availabilityViolations = this.validateLeadAvailability(
        assignment.leadId,
        assignment.shiftId,
        context
      );
      violations.push(...availabilityViolations);

      const preferenceViolations = this.validateLeadPreferences(
        assignment.leadId,
        assignment.shiftId,
        context
      );
      violations.push(...preferenceViolations);
    }

    const totalCost = this.calculateCost(violations);
    const maxPossibleCost = this.calculateMaxPossibleCost(context);
    const score = this.calculateScore(violations, maxPossibleCost);

    return {
      isValid: violations.filter(v => v.severity === 'error').length === 0,
      violations,
      totalCost,
      score
    };
  }

  private validateLeadAvailability(
    leadId: LeadID,
    shiftId: ShiftID,
    context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];
    const shift = context.shiftRequirementsMap.get(shiftId);
    const lead = context.leadProfileMap.get(leadId);

    if (!shift || !lead) return violations;

    // Check explicit availability data
    const isExplicitlyAvailable = context.leadAvailabilityMap
      .get(leadId)
      ?.get(shiftId);

    if (isExplicitlyAvailable === false) {
      violations.push(this.createViolation(
        `Lead ${lead.name} (${leadId}) is not available for shift ${shiftId}`,
        this.options.unavailabilityPenalty!,
        this.options.strictAvailability ? 'error' : 'warning',
        [shiftId],
        [leadId],
        [
          `Remove ${lead.name} from shift ${shiftId}`,
          'Find an alternative lead who is available during this time',
          'Check if the lead\'s availability can be changed',
          'Consider splitting the shift if partial availability exists'
        ]
      ));
    }

    // Check availability based on time ranges
    const timeConflicts = this.checkTimeRangeAvailability(
      leadId,
      shift.timeRange,
      context
    );
    violations.push(...timeConflicts);

    return violations;
  }

  private validateLeadPreferences(
    leadId: LeadID,
    shiftId: ShiftID,
    context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const _preference = context.leadPreferenceMap
      .get(leadId)
      ?.get(shiftId);
    
    const lead = context.leadProfileMap.get(leadId);
    const shift = context.shiftRequirementsMap.get(shiftId);

    if (!lead || !shift) return violations;

    // Check if lead has stated they're unavailable for this shift
    const leadPreferences = context.request.preferences.filter(
      p => p.leadId === leadId && p.shiftId === shiftId
    );

    for (const pref of leadPreferences) {
      if (!pref.isAvailable) {
        violations.push(this.createViolation(
          `Lead ${lead.name} (${leadId}) has marked themselves as unavailable for shift ${shiftId}`,
          this.options.unavailabilityPenalty!,
          'error',
          [shiftId],
          [leadId],
          [
            `Remove ${lead.name} from shift ${shiftId}`,
            'Respect lead\'s availability preferences',
            'Find an alternative lead for this shift'
          ]
        ));
      } else if (pref.preference < this.options.preferenceThreshold!) {
        violations.push(this.createViolation(
          `Lead ${lead.name} (${leadId}) has low preference (${pref.preference}/${5}) for shift ${shiftId}`,
          this.options.lowPreferencePenalty!,
          'warning',
          [shiftId],
          [leadId],
          [
            'Consider assigning a lead with higher preference for this shift',
            'Check if shift timing or requirements can be adjusted',
            'Balance low preferences with coverage needs'
          ]
        ));
      }
    }

    return violations;
  }

  private checkTimeRangeAvailability(
    leadId: LeadID,
    shiftTimeRange: TimeRange,
    context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];
    const lead = context.leadProfileMap.get(leadId);

    if (!lead) return violations;

    // Get all availability windows for this lead
    const leadAvailabilities = context.request.availabilities.filter(
      availability => availability.leadId === leadId
    );

    // Check if there's any availability window that covers the shift time
    let hasAvailabilityWindow = false;
    let hasConflictingUnavailability = false;

    for (const availability of leadAvailabilities) {
      const overlapResult = this.checkTimeRangeOverlap(
        shiftTimeRange,
        availability.timeRange
      );

      if (overlapResult.hasOverlap) {
        if (availability.available) {
          // Check if this availability window fully covers the shift
          if (overlapResult.fullyContained) {
            hasAvailabilityWindow = true;
          }
        } else {
          // Lead is explicitly unavailable during this time
          hasConflictingUnavailability = true;
        }
      }
    }

    // If lead is explicitly unavailable during shift time
    if (hasConflictingUnavailability) {
      violations.push(this.createViolation(
        `Lead ${lead.name} (${leadId}) has conflicting unavailability during shift time`,
        this.options.unavailabilityPenalty!,
        'error',
        undefined,
        [leadId],
        [
          `Adjust shift timing to avoid unavailable periods`,
          'Find alternative lead for this time slot',
          'Check if unavailability can be resolved'
        ]
      ));
    }

    // If no explicit availability window covers the shift
    if (!hasAvailabilityWindow && leadAvailabilities.length > 0) {
      violations.push(this.createViolation(
        `Lead ${lead.name} (${leadId}) has no availability window covering the full shift duration`,
        this.options.lowPreferencePenalty!,
        'warning',
        undefined,
        [leadId],
        [
          'Verify lead\'s availability for this time period',
          'Consider if partial availability is acceptable',
          'Update availability windows if needed'
        ]
      ));
    }

    return violations;
  }

  private checkTimeRangeOverlap(
    timeRange1: TimeRange,
    timeRange2: TimeRange
  ): { hasOverlap: boolean; fullyContained: boolean; overlapDuration?: number } {
    const start1 = timeRange1.start.getTime();
    const end1 = timeRange1.end.getTime();
    const start2 = timeRange2.start.getTime();
    const end2 = timeRange2.end.getTime();

    // Check for any overlap
    const hasOverlap = start1 < end2 && start2 < end1;
    
    if (!hasOverlap) {
      return { hasOverlap: false, fullyContained: false };
    }

    // Check if timeRange1 is fully contained within timeRange2
    const fullyContained = start2 <= start1 && end1 <= end2;

    // Calculate overlap duration
    const overlapStart = Math.max(start1, start2);
    const overlapEnd = Math.min(end1, end2);
    const overlapDuration = overlapEnd - overlapStart;

    return {
      hasOverlap,
      fullyContained,
      overlapDuration
    };
  }

  private calculateMaxPossibleCost(context: SchedulingContext): number {
    // Calculate theoretical maximum cost
    let maxCost = 0;
    
    // Assume all assignments violate availability
    const totalPossibleAssignments = context.request.shifts.reduce(
      (sum, shift) => sum + shift.requiredLeads, 0
    );
    
    maxCost += totalPossibleAssignments * this.options.unavailabilityPenalty!;
    maxCost += totalPossibleAssignments * this.options.lowPreferencePenalty!;
    
    return maxCost;
  }
}