/**
 * Fairness Constraint - Promotes fair distribution of shifts and balances workload across leads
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

export interface FairnessConstraintOptions {
  maxWorkloadVariance?: number;       // Maximum acceptable variance in shift counts
  maxHoursVariance?: number;          // Maximum acceptable variance in total hours
  considerPreferences?: boolean;      // Factor in preference satisfaction for fairness
  considerShiftTypes?: boolean;       // Balance different types of shifts (priority levels)
  unfairnessPenalty?: number;         // Cost per unit of unfairness
  priorityImbalancePenalty?: number;  // Cost for imbalanced high-priority shift distribution
  minShiftsPerLead?: number;          // Minimum shifts each lead should get (if possible)
}

export class FairnessConstraint extends Constraint {
  private readonly options: FairnessConstraintOptions;

  constructor(
    type: ConstraintType = ConstraintType.SOFT,
    weight: number = 0.7,
    options: FairnessConstraintOptions = {}
  ) {
    super('Fairness Constraint', type, weight);
    this.options = {
      maxWorkloadVariance: 2.0,
      maxHoursVariance: 8.0,
      considerPreferences: true,
      considerShiftTypes: true,
      unfairnessPenalty: 3.0,
      priorityImbalancePenalty: 5.0,
      minShiftsPerLead: 1,
      ...options
    };
  }

  validate(
    schedule: ScheduleCandidate,
    context: SchedulingContext
  ): ConstraintValidationResult {
    const violations: ConstraintViolation[] = [];
    const fairnessMetrics = this.calculateFairnessMetrics(schedule, context);

    // Validate shift count distribution
    const shiftCountViolations = this.validateShiftCountFairness(
      fairnessMetrics, context
    );
    violations.push(...shiftCountViolations);

    // Validate hours distribution
    const hoursViolations = this.validateHoursFairness(
      fairnessMetrics, context
    );
    violations.push(...hoursViolations);

    // Validate preference satisfaction fairness
    if (this.options.considerPreferences) {
      const preferenceViolations = this.validatePreferenceFairness(
        fairnessMetrics, context
      );
      violations.push(...preferenceViolations);
    }

    // Validate shift type distribution
    if (this.options.considerShiftTypes) {
      const shiftTypeViolations = this.validateShiftTypeFairness(
        fairnessMetrics, context
      );
      violations.push(...shiftTypeViolations);
    }

    // Validate minimum shifts per lead
    if (this.options.minShiftsPerLead) {
      const minShiftsViolations = this.validateMinimumShifts(
        fairnessMetrics, context
      );
      violations.push(...minShiftsViolations);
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

  private calculateFairnessMetrics(
    schedule: ScheduleCandidate,
    context: SchedulingContext
  ): FairnessMetrics {
    const metrics: FairnessMetrics = {
      leadWorkloads: new Map(),
      shiftCountStats: { mean: 0, variance: 0, min: Infinity, max: 0 },
      hoursStats: { mean: 0, variance: 0, min: Infinity, max: 0 },
      preferenceStats: { mean: 0, variance: 0, min: Infinity, max: 0 },
      priorityDistribution: new Map()
    };

    // Initialize workloads for all leads
    for (const lead of context.leadProfileMap.values()) {
      metrics.leadWorkloads.set(lead.id, {
        leadId: lead.id,
        leadName: lead.name,
        shiftCount: 0,
        totalHours: 0,
        preferenceScore: 0,
        highPriorityShifts: 0,
        shifts: []
      });
    }

    // Process assignments
    for (const assignment of schedule.assignments) {
      const workload = metrics.leadWorkloads.get(assignment.leadId);
      const shift = context.shiftRequirementsMap.get(assignment.shiftId);
      
      if (!workload || !shift) continue;

      const shiftDuration = this.calculateShiftDuration(shift.timeRange);
      const preference = context.leadPreferenceMap
        .get(assignment.leadId)
        ?.get(assignment.shiftId) || 3; // Default neutral preference

      workload.shiftCount++;
      workload.totalHours += shiftDuration;
      workload.preferenceScore += preference;
      workload.shifts.push(assignment.shiftId);

      if (shift.priority >= 4) { // High priority shifts
        workload.highPriorityShifts++;
      }
    }

    // Calculate statistics
    this.calculateWorkloadStatistics(metrics);
    this.calculatePriorityDistribution(metrics);

    return metrics;
  }

  private validateShiftCountFairness(
    metrics: FairnessMetrics,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];

    if (metrics.shiftCountStats.variance > this.options.maxWorkloadVariance!) {
      const unfairnessLevel = metrics.shiftCountStats.variance - this.options.maxWorkloadVariance!;
      
      // Find leads with disproportionate workloads
      const overworkedLeads: string[] = [];
      const underworkedLeads: string[] = [];
      
      for (const workload of metrics.leadWorkloads.values()) {
        if (workload.shiftCount > metrics.shiftCountStats.mean + 1.5) {
          overworkedLeads.push(`${workload.leadName} (${workload.shiftCount} shifts)`);
        } else if (workload.shiftCount < metrics.shiftCountStats.mean - 1.5) {
          underworkedLeads.push(`${workload.leadName} (${workload.shiftCount} shifts)`);
        }
      }

      violations.push(this.createViolation(
        `Workload distribution is unfair: variance ${metrics.shiftCountStats.variance.toFixed(2)} exceeds limit of ${this.options.maxWorkloadVariance}`,
        unfairnessLevel * this.options.unfairnessPenalty!,
        'warning',
        undefined,
        undefined,
        [
          `Redistribute shifts more evenly across leads`,
          overworkedLeads.length > 0 ? `Reduce shifts for: ${overworkedLeads.join(', ')}` : undefined,
          underworkedLeads.length > 0 ? `Increase shifts for: ${underworkedLeads.join(', ')}` : undefined,
          'Consider lead availability and preferences when rebalancing',
          'Review if some leads need different workload targets'
        ].filter(Boolean)
      ));
    }

    return violations;
  }

  private validateHoursFairness(
    metrics: FairnessMetrics,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];

    if (metrics.hoursStats.variance > this.options.maxHoursVariance!) {
      const unfairnessLevel = metrics.hoursStats.variance - this.options.maxHoursVariance!;
      
      violations.push(this.createViolation(
        `Hours distribution is unfair: variance ${metrics.hoursStats.variance.toFixed(2)} exceeds limit of ${this.options.maxHoursVariance}`,
        unfairnessLevel * this.options.unfairnessPenalty!,
        'warning',
        undefined,
        undefined,
        [
          'Balance total hours more evenly across leads',
          'Consider shift duration when distributing assignments',
          'Account for different shift lengths in fairness calculations'
        ]
      ));
    }

    return violations;
  }

  private validatePreferenceFairness(
    metrics: FairnessMetrics,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];

    // Check if some leads consistently get their preferred shifts while others don't
    const avgPreferences: Array<{ leadId: LeadID; leadName: string; avgPreference: number; shiftCount: number }> = [];
    
    for (const workload of metrics.leadWorkloads.values()) {
      if (workload.shiftCount > 0) {
        avgPreferences.push({
          leadId: workload.leadId,
          leadName: workload.leadName,
          avgPreference: workload.preferenceScore / workload.shiftCount,
          shiftCount: workload.shiftCount
        });
      }
    }

    avgPreferences.sort((a, b) => b.avgPreference - a.avgPreference);

    if (avgPreferences.length >= 2) {
      const highest = avgPreferences[0];
      const lowest = avgPreferences[avgPreferences.length - 1];
      const preferenceDiff = highest.avgPreference - lowest.avgPreference;

      if (preferenceDiff > 1.5) { // Significant preference satisfaction gap
        violations.push(this.createViolation(
          `Preference satisfaction is unfair: ${highest.leadName} has average preference ${highest.avgPreference.toFixed(2)} while ${lowest.leadName} has ${lowest.avgPreference.toFixed(2)}`,
          preferenceDiff * this.options.unfairnessPenalty!,
          'warning',
          undefined,
          [highest.leadId, lowest.leadId],
          [
            'Balance preference satisfaction more evenly',
            `Consider giving ${lowest.leadName} more preferred shifts`,
            `Review if ${highest.leadName} is getting too many preferred assignments`,
            'Factor in historical preference satisfaction'
          ]
        ));
      }
    }

    return violations;
  }

  private validateShiftTypeFairness(
    metrics: FairnessMetrics,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];

    // Check distribution of high-priority shifts
    const highPriorityLeads = Array.from(metrics.leadWorkloads.values())
      .filter(w => w.highPriorityShifts > 0)
      .sort((a, b) => b.highPriorityShifts - a.highPriorityShifts);

    if (highPriorityLeads.length >= 2) {
      const highest = highPriorityLeads[0];
      const lowest = highPriorityLeads[highPriorityLeads.length - 1];
      const priorityDiff = highest.highPriorityShifts - lowest.highPriorityShifts;

      if (priorityDiff > 2) { // Significant imbalance in high-priority shifts
        violations.push(this.createViolation(
          `High-priority shift distribution is imbalanced: ${highest.leadName} has ${highest.highPriorityShifts} while ${lowest.leadName} has ${lowest.highPriorityShifts}`,
          priorityDiff * this.options.priorityImbalancePenalty!,
          'warning',
          undefined,
          [highest.leadId, lowest.leadId],
          [
            'Distribute high-priority shifts more evenly',
            'Consider lead experience and skills for priority assignments',
            'Rotate high-responsibility shifts among qualified leads',
            'Ensure all leads get opportunity for important assignments'
          ]
        ));
      }
    }

    return violations;
  }

  private validateMinimumShifts(
    metrics: FairnessMetrics,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];

    const leadsWithNoShifts: string[] = [];
    const leadsWithFewShifts: string[] = [];

    for (const workload of metrics.leadWorkloads.values()) {
      if (workload.shiftCount === 0) {
        leadsWithNoShifts.push(workload.leadName);
      } else if (workload.shiftCount < this.options.minShiftsPerLead!) {
        leadsWithFewShifts.push(`${workload.leadName} (${workload.shiftCount} shifts)`);
      }
    }

    if (leadsWithNoShifts.length > 0) {
      violations.push(this.createViolation(
        `${leadsWithNoShifts.length} lead(s) have no shifts assigned: ${leadsWithNoShifts.join(', ')}`,
        leadsWithNoShifts.length * this.options.unfairnessPenalty!,
        'warning',
        undefined,
        undefined,
        [
          'Ensure all available leads get at least some shifts',
          'Check availability and preferences for unassigned leads',
          'Consider if minimum shift requirements are realistic',
          'Review team size vs available shifts'
        ]
      ));
    }

    if (leadsWithFewShifts.length > 0) {
      violations.push(this.createViolation(
        `${leadsWithFewShifts.length} lead(s) have fewer than minimum ${this.options.minShiftsPerLead} shifts: ${leadsWithFewShifts.join(', ')}`,
        leadsWithFewShifts.length * this.options.unfairnessPenalty! * 0.5,
        'warning',
        undefined,
        undefined,
        [
          `Assign additional shifts to leads below minimum of ${this.options.minShiftsPerLead}`,
          'Balance minimum requirements with other constraints',
          'Consider adjusting minimum shift requirements'
        ]
      ));
    }

    return violations;
  }

  private calculateWorkloadStatistics(metrics: FairnessMetrics): void {
    const workloads = Array.from(metrics.leadWorkloads.values());
    
    // Shift count statistics
    const shiftCounts = workloads.map(w => w.shiftCount);
    metrics.shiftCountStats = this.calculateStats(shiftCounts);
    
    // Hours statistics
    const hours = workloads.map(w => w.totalHours);
    metrics.hoursStats = this.calculateStats(hours);
    
    // Preference statistics
    const preferences = workloads
      .filter(w => w.shiftCount > 0)
      .map(w => w.preferenceScore / w.shiftCount);
    metrics.preferenceStats = this.calculateStats(preferences);
  }

  private calculatePriorityDistribution(metrics: FairnessMetrics): void {
    // Calculate distribution of different priority levels
    for (const workload of metrics.leadWorkloads.values()) {
      if (!metrics.priorityDistribution.has(workload.leadId)) {
        metrics.priorityDistribution.set(workload.leadId, {
          leadId: workload.leadId,
          highPriority: workload.highPriorityShifts,
          totalShifts: workload.shiftCount
        });
      }
    }
  }

  private calculateStats(values: number[]): StatisticsResult {
    if (values.length === 0) {
      return { mean: 0, variance: 0, min: 0, max: 0 };
    }

    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    const min = Math.min(...values);
    const max = Math.max(...values);

    return { mean, variance, min, max };
  }

  private calculateShiftDuration(timeRange: TimeRange): number {
    return (timeRange.end.getTime() - timeRange.start.getTime()) / (1000 * 60 * 60); // hours
  }

  private calculateMaxPossibleCost(context: SchedulingContext): number {
    const leadCount = context.leadProfileMap.size;
    const totalShifts = context.request.shifts.length;
    
    // Worst case: completely unfair distribution
    let maxCost = 0;
    
    // Maximum workload variance penalty
    maxCost += this.options.maxWorkloadVariance! * this.options.unfairnessPenalty!;
    
    // Maximum hours variance penalty
    maxCost += this.options.maxHoursVariance! * this.options.unfairnessPenalty!;
    
    // Maximum preference unfairness
    maxCost += 4 * this.options.unfairnessPenalty!; // Max preference difference
    
    // Maximum priority imbalance
    maxCost += totalShifts * this.options.priorityImbalancePenalty!;
    
    // Minimum shifts violations
    if (this.options.minShiftsPerLead) {
      maxCost += leadCount * this.options.unfairnessPenalty!;
    }
    
    return maxCost;
  }
}

// Supporting interfaces
interface FairnessMetrics {
  leadWorkloads: Map<LeadID, LeadWorkload>;
  shiftCountStats: StatisticsResult;
  hoursStats: StatisticsResult;
  preferenceStats: StatisticsResult;
  priorityDistribution: Map<LeadID, PriorityDistribution>;
}

interface LeadWorkload {
  leadId: LeadID;
  leadName: string;
  shiftCount: number;
  totalHours: number;
  preferenceScore: number;
  highPriorityShifts: number;
  shifts: ShiftID[];
}

interface StatisticsResult {
  mean: number;
  variance: number;
  min: number;
  max: number;
}

interface PriorityDistribution {
  leadId: LeadID;
  highPriority: number;
  totalShifts: number;
}