/**
 * Shift Limit Constraint - Enforces maximum shifts per lead per period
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

export interface ShiftLimitConstraintOptions {
  enforceMaxShiftsPerWeek?: boolean;      // Use lead's maxShiftsPerWeek setting
  enforceMinRestHours?: boolean;          // Use lead's minRestHoursBetweenShifts setting
  enforceMaxConsecutiveShifts?: number;   // Max consecutive shifts (optional)
  enforceMaxHoursPerPeriod?: number;      // Max total hours per scheduling period
  overworkPenalty?: number;               // Cost per excess shift
  restViolationPenalty?: number;          // Cost per rest hour violation
  burnoutThreshold?: number;              // Shifts per week that indicate burnout risk
}

export class ShiftLimitConstraint extends Constraint {
  private readonly options: ShiftLimitConstraintOptions;

  constructor(
    type: ConstraintType = ConstraintType.HARD,
    weight: number = 1.0,
    options: ShiftLimitConstraintOptions = {}
  ) {
    super('Shift Limit Constraint', type, weight);
    this.options = {
      enforceMaxShiftsPerWeek: true,
      enforceMinRestHours: true,
      overworkPenalty: 8.0,
      restViolationPenalty: 12.0,
      burnoutThreshold: 6,
      ...options
    };
  }

  validate(
    schedule: ScheduleCandidate,
    context: SchedulingContext
  ): ConstraintValidationResult {
    const violations: ConstraintViolation[] = [];
    const leadWorkloads = this.calculateLeadWorkloads(schedule, context);

    // Validate each lead's workload constraints
    for (const [leadId, workload] of leadWorkloads.entries()) {
      const lead = context.leadProfileMap.get(leadId);
      if (!lead) continue;

      // Check maximum shifts per week
      if (this.options.enforceMaxShiftsPerWeek) {
        const weeklyViolations = this.validateWeeklyShiftLimits(
          leadId, workload, lead, context
        );
        violations.push(...weeklyViolations);
      }

      // Check minimum rest hours between shifts
      if (this.options.enforceMinRestHours) {
        const restViolations = this.validateRestHours(
          leadId, workload, lead, context
        );
        violations.push(...restViolations);
      }

      // Check maximum consecutive shifts
      if (this.options.enforceMaxConsecutiveShifts) {
        const consecutiveViolations = this.validateConsecutiveShifts(
          leadId, workload, this.options.enforceMaxConsecutiveShifts, context
        );
        violations.push(...consecutiveViolations);
      }

      // Check maximum hours per period
      if (this.options.enforceMaxHoursPerPeriod) {
        const hoursViolations = this.validateMaxHours(
          leadId, workload, this.options.enforceMaxHoursPerPeriod, context
        );
        violations.push(...hoursViolations);
      }

      // Check for burnout risk
      const burnoutViolations = this.validateBurnoutRisk(
        leadId, workload, lead, context
      );
      violations.push(...burnoutViolations);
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

  private calculateLeadWorkloads(
    schedule: ScheduleCandidate,
    context: SchedulingContext
  ): Map<LeadID, LeadWorkload> {
    const workloads = new Map<LeadID, LeadWorkload>();

    // Initialize workload for each lead
    for (const leadId of context.leadProfileMap.keys()) {
      workloads.set(leadId, {
        leadId,
        shifts: [],
        totalHours: 0,
        weeklyShiftCounts: new Map(),
        consecutiveShiftGroups: []
      });
    }

    // Process each assignment
    for (const assignment of schedule.assignments) {
      const workload = workloads.get(assignment.leadId);
      const shift = context.shiftRequirementsMap.get(assignment.shiftId);
      
      if (!workload || !shift) continue;

      const shiftDuration = this.calculateShiftDuration(shift.timeRange);
      const weekKey = this.getWeekKey(shift.timeRange.start);

      workload.shifts.push({
        shiftId: assignment.shiftId,
        timeRange: shift.timeRange,
        duration: shiftDuration
      });
      workload.totalHours += shiftDuration;

      // Update weekly counts
      const currentWeeklyCount = workload.weeklyShiftCounts.get(weekKey) || 0;
      workload.weeklyShiftCounts.set(weekKey, currentWeeklyCount + 1);
    }

    // Sort shifts by start time and calculate consecutive groups
    for (const workload of workloads.values()) {
      workload.shifts.sort((a, b) => 
        a.timeRange.start.getTime() - b.timeRange.start.getTime()
      );
      workload.consecutiveShiftGroups = this.calculateConsecutiveGroups(workload.shifts);
    }

    return workloads;
  }

  private validateWeeklyShiftLimits(
    leadId: LeadID,
    workload: LeadWorkload,
    lead: { name: string; maxShiftsPerWeek: number },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];

    for (const [weekKey, shiftCount] of workload.weeklyShiftCounts.entries()) {
      if (shiftCount > lead.maxShiftsPerWeek) {
        const excess = shiftCount - lead.maxShiftsPerWeek;
        const affectedShifts = workload.shifts
          .filter(s => this.getWeekKey(s.timeRange.start) === weekKey)
          .map(s => s.shiftId);

        violations.push(this.createViolation(
          `Lead ${lead.name} (${leadId}) is assigned ${shiftCount} shifts in week ${weekKey}, exceeding limit of ${lead.maxShiftsPerWeek} (excess: ${excess})`,
          excess * this.options.overworkPenalty!,
          'error',
          affectedShifts,
          [leadId],
          [
            `Reduce ${lead.name}'s shifts by ${excess} in week ${weekKey}`,
            'Distribute excess shifts to other available leads',
            'Consider increasing the weekly shift limit if operationally necessary',
            'Review workload distribution across the team'
          ]
        ));
      }
    }

    return violations;
  }

  private validateRestHours(
    leadId: LeadID,
    workload: LeadWorkload,
    lead: { name: string; minRestHoursBetweenShifts: number },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];

    for (let i = 0; i < workload.shifts.length - 1; i++) {
      const currentShift = workload.shifts[i];
      const nextShift = workload.shifts[i + 1];

      const restHours = this.calculateRestHours(
        currentShift.timeRange.end,
        nextShift.timeRange.start
      );

      if (restHours < lead.minRestHoursBetweenShifts) {
        const shortage = lead.minRestHoursBetweenShifts - restHours;
        
        violations.push(this.createViolation(
          `Lead ${lead.name} (${leadId}) has insufficient rest between shifts: ${restHours.toFixed(1)}h actual vs ${lead.minRestHoursBetweenShifts}h required (shortage: ${shortage.toFixed(1)}h)`,
          shortage * this.options.restViolationPenalty!,
          'error',
          [currentShift.shiftId, nextShift.shiftId],
          [leadId],
          [
            `Reschedule one of the conflicting shifts for ${lead.name}`,
            'Add more time between consecutive shifts',
            'Assign one of the shifts to a different lead',
            'Consider if rest requirements can be temporarily reduced'
          ]
        ));
      }
    }

    return violations;
  }

  private validateConsecutiveShifts(
    leadId: LeadID,
    workload: LeadWorkload,
    maxConsecutive: number,
    context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];
    const lead = context.leadProfileMap.get(leadId);

    if (!lead) return violations;

    for (const group of workload.consecutiveShiftGroups) {
      if (group.length > maxConsecutive) {
        const excess = group.length - maxConsecutive;
        
        violations.push(this.createViolation(
          `Lead ${lead.name} (${leadId}) has ${group.length} consecutive shifts, exceeding limit of ${maxConsecutive} (excess: ${excess})`,
          excess * this.options.overworkPenalty!,
          'warning',
          group.map(s => s.shiftId),
          [leadId],
          [
            `Break up consecutive shift sequence for ${lead.name}`,
            'Add rest days between some shifts',
            'Distribute some shifts to other leads',
            'Consider if consecutive shift limit can be increased'
          ]
        ));
      }
    }

    return violations;
  }

  private validateMaxHours(
    leadId: LeadID,
    workload: LeadWorkload,
    maxHours: number,
    context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];
    const lead = context.leadProfileMap.get(leadId);

    if (!lead || workload.totalHours <= maxHours) return violations;

    const excessHours = workload.totalHours - maxHours;
    
    violations.push(this.createViolation(
      `Lead ${lead.name} (${leadId}) is assigned ${workload.totalHours.toFixed(1)} hours, exceeding limit of ${maxHours} hours (excess: ${excessHours.toFixed(1)}h)`,
      excessHours * (this.options.overworkPenalty! / 2), // Less penalty than shift count violations
      'error',
      workload.shifts.map(s => s.shiftId),
      [leadId],
      [
        `Reduce ${lead.name}'s total hours by ${excessHours.toFixed(1)}`,
        'Remove some shift assignments',
        'Consider shorter shifts or partial coverage',
        'Distribute hours more evenly across leads'
      ]
    ));

    return violations;
  }

  private validateBurnoutRisk(
    leadId: LeadID,
    workload: LeadWorkload,
    lead: { name: string; maxShiftsPerWeek: number },
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];

    if (!this.options.burnoutThreshold) return violations;

    for (const [weekKey, shiftCount] of workload.weeklyShiftCounts.entries()) {
      if (shiftCount >= this.options.burnoutThreshold) {
        const affectedShifts = workload.shifts
          .filter(s => this.getWeekKey(s.timeRange.start) === weekKey)
          .map(s => s.shiftId);

        violations.push(this.createViolation(
          `Lead ${lead.name} (${leadId}) is at burnout risk with ${shiftCount} shifts in week ${weekKey} (threshold: ${this.options.burnoutThreshold})`,
          (shiftCount - this.options.burnoutThreshold + 1) * 2.0,
          'warning',
          affectedShifts,
          [leadId],
          [
            `Monitor ${lead.name} for signs of fatigue or burnout`,
            'Consider reducing shift assignments in subsequent weeks',
            'Ensure adequate support and resources are available',
            'Review if burnout threshold needs adjustment'
          ]
        ));
      }
    }

    return violations;
  }

  // Helper methods
  private calculateShiftDuration(timeRange: TimeRange): number {
    return (timeRange.end.getTime() - timeRange.start.getTime()) / (1000 * 60 * 60); // hours
  }

  private calculateRestHours(shiftEnd: Date, nextShiftStart: Date): number {
    return (nextShiftStart.getTime() - shiftEnd.getTime()) / (1000 * 60 * 60); // hours
  }

  private getWeekKey(date: Date): string {
    const week = Math.floor(date.getTime() / (7 * 24 * 60 * 60 * 1000));
    return `week-${week}`;
  }

  private calculateConsecutiveGroups(shifts: ShiftDetail[]): ShiftDetail[][] {
    if (shifts.length === 0) return [];

    const groups: ShiftDetail[][] = [];
    let currentGroup: ShiftDetail[] = [shifts[0]];

    for (let i = 1; i < shifts.length; i++) {
      const prevShift = shifts[i - 1];
      const currentShift = shifts[i];
      
      // Check if shifts are consecutive (within 24 hours)
      const timeBetween = currentShift.timeRange.start.getTime() - prevShift.timeRange.end.getTime();
      const hoursBetwee = timeBetween / (1000 * 60 * 60);
      
      if (hoursBetwee <= 24) {
        currentGroup.push(currentShift);
      } else {
        groups.push(currentGroup);
        currentGroup = [currentShift];
      }
    }
    
    groups.push(currentGroup);
    return groups.filter(group => group.length > 1); // Only return actual consecutive groups
  }

  private calculateMaxPossibleCost(context: SchedulingContext): number {
    let maxCost = 0;
    
    // Estimate worst case violations for each lead
    for (const lead of context.leadProfileMap.values()) {
      // Assume maximum overwork violations
      maxCost += lead.maxShiftsPerWeek * this.options.overworkPenalty!;
      
      // Assume rest violations between all possible shifts
      maxCost += lead.maxShiftsPerWeek * this.options.restViolationPenalty!;
      
      // Add burnout risk costs
      if (this.options.burnoutThreshold) {
        maxCost += (lead.maxShiftsPerWeek - this.options.burnoutThreshold + 1) * 2.0;
      }
    }
    
    return maxCost;
  }
}

// Supporting interfaces
interface LeadWorkload {
  leadId: LeadID;
  shifts: ShiftDetail[];
  totalHours: number;
  weeklyShiftCounts: Map<string, number>;
  consecutiveShiftGroups: ShiftDetail[][];
}

interface ShiftDetail {
  shiftId: ShiftID;
  timeRange: TimeRange;
  duration: number;
}