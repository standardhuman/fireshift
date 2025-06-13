import {
  SchedulingContext,
  ScheduleCandidate,
  ScheduleAssignment,
  LeadID,
  ShiftID,
  Shift,
  Lead,
} from '../types/scheduling.types';
import { ScheduleGenerator } from '../core/ScheduleGenerator';

interface ShiftAssignmentScore {
  shiftId: ShiftID;
  leadId: LeadID;
  score: number;
  preference: number;
  isAvailable: boolean;
}

/**
 * Greedy algorithm for fast initial schedule generation
 */
export class GreedyScheduler {
  private context: SchedulingContext;
  private assignments: ScheduleAssignment[] = [];
  private leadAssignmentCount: Map<LeadID, number> = new Map();
  private shiftAssignments: Map<ShiftID, Set<LeadID>> = new Map();

  constructor(context: SchedulingContext) {
    this.context = context;
    this.initialize();
  }

  /**
   * Initialize data structures
   */
  private initialize(): void {
    // Initialize lead assignment counts
    this.context.request.leads.forEach(lead => {
      this.leadAssignmentCount.set(lead.id, 0);
    });

    // Initialize shift assignments
    this.context.request.shifts.forEach(shift => {
      this.shiftAssignments.set(shift.id, new Set());
    });
  }

  /**
   * Generate schedule using greedy algorithm
   */
  generate(): ScheduleCandidate {
    // Sort shifts by priority (highest first)
    const sortedShifts = [...this.context.request.shifts].sort(
      (a, b) => b.priority - a.priority
    );

    // Process each shift
    for (const shift of sortedShifts) {
      this.assignLeadsToShift(shift);
    }

    // Calculate metrics
    const metrics = ScheduleGenerator.calculateMetrics(this.assignments, this.context);

    // Calculate overall fitness
    const fitness = this.calculateFitness(metrics);

    return {
      assignments: this.assignments,
      fitness,
      metrics,
    };
  }

  /**
   * Assign leads to a specific shift
   */
  private assignLeadsToShift(shift: Shift): void {
    // Get all possible assignments for this shift
    const possibleAssignments = this.getPossibleAssignments(shift);

    // Sort by score (highest first)
    possibleAssignments.sort((a, b) => b.score - a.score);

    // Assign leads up to the required number
    let assigned = 0;
    for (const assignment of possibleAssignments) {
      if (assigned >= shift.requiredLeads) break;

      // Check if lead can be assigned (not over capacity, meets requirements)
      if (this.canAssignLead(assignment.leadId, shift)) {
        this.assignments.push({
          shiftId: shift.id,
          leadId: assignment.leadId,
          confidence: this.calculateConfidence(assignment),
        });

        // Update tracking
        const currentCount = this.leadAssignmentCount.get(assignment.leadId) || 0;
        this.leadAssignmentCount.set(assignment.leadId, currentCount + 1);
        this.shiftAssignments.get(shift.id)!.add(assignment.leadId);

        assigned++;
      }
    }
  }

  /**
   * Get all possible lead assignments for a shift
   */
  private getPossibleAssignments(shift: Shift): ShiftAssignmentScore[] {
    const assignments: ShiftAssignmentScore[] = [];

    for (const lead of this.context.request.leads) {
      // Check availability
      const isAvailable = this.context.leadAvailabilityMap
        .get(lead.id)
        ?.get(shift.id) || false;

      if (!isAvailable) continue;

      // Get preference
      const preference = this.context.leadPreferenceMap
        .get(lead.id)
        ?.get(shift.id) || 0;

      // Calculate score
      const score = this.calculateAssignmentScore(lead, shift, preference);

      assignments.push({
        shiftId: shift.id,
        leadId: lead.id,
        score,
        preference,
        isAvailable,
      });
    }

    return assignments;
  }

  /**
   * Calculate score for a potential assignment
   */
  private calculateAssignmentScore(
    lead: Lead,
    shift: Shift,
    preference: number
  ): number {
    let score = 0;

    // Preference weight (0-50 points)
    score += preference * 10;

    // Experience match (0-20 points)
    if (shift.minExperience !== undefined) {
      if (lead.experience >= shift.minExperience) {
        score += 20;
      } else {
        // Penalize but don't exclude
        score -= (shift.minExperience - lead.experience) * 5;
      }
    }

    // Skills match (0-20 points)
    if (shift.skills && shift.skills.length > 0) {
      const matchedSkills = shift.skills.filter(skill => 
        lead.skills.includes(skill)
      ).length;
      score += (matchedSkills / shift.skills.length) * 20;
    }

    // Workload balance (0-10 points)
    // Prefer leads with fewer assignments
    const currentAssignments = this.leadAssignmentCount.get(lead.id) || 0;
    const maxAssignments = lead.maxShiftsPerWeek;
    const workloadRatio = currentAssignments / maxAssignments;
    score += (1 - workloadRatio) * 10;

    // Team match bonus (0-10 points)
    if (lead.teamIds.includes(shift.teamId)) {
      score += 10;
    }

    return Math.max(0, score); // Ensure non-negative
  }

  /**
   * Check if a lead can be assigned to a shift
   */
  private canAssignLead(leadId: LeadID, shift: Shift): boolean {
    const lead = this.context.leadProfileMap.get(leadId);
    if (!lead) return false;

    // Check max shifts per week
    const currentAssignments = this.leadAssignmentCount.get(leadId) || 0;
    if (currentAssignments >= lead.maxShiftsPerWeek) {
      return false;
    }

    // Check minimum experience if required
    if (shift.minExperience !== undefined && lead.experience < shift.minExperience) {
      // For greedy algorithm, we'll allow this but with lower score
      // In a stricter implementation, we might return false here
    }

    // Check required skills
    if (shift.skills && shift.skills.length > 0) {
      const hasAllSkills = shift.skills.every(skill => lead.skills.includes(skill));
      if (!hasAllSkills) {
        // For greedy algorithm, we'll allow partial matches
        // In a stricter implementation, we might return false here
      }
    }

    // Check for rest hours between shifts (simplified check)
    // In a real implementation, we'd check actual shift times
    // For now, we'll assume this is handled elsewhere

    return true;
  }

  /**
   * Calculate confidence score for an assignment
   */
  private calculateConfidence(assignment: ShiftAssignmentScore): number {
    // Base confidence on preference and availability
    let confidence = 0.5; // Base confidence

    // Add preference component (0-0.3)
    confidence += (assignment.preference / 5) * 0.3;

    // Add score component (0-0.2)
    // Normalize score to 0-1 range (assuming max score of 120)
    confidence += Math.min(assignment.score / 120, 1) * 0.2;

    return Math.min(confidence, 1); // Cap at 1
  }

  /**
   * Calculate overall fitness score
   */
  private calculateFitness(metrics: { coverageRate: number; preferenceScore: number; workloadBalance: number; constraintViolations: number; }): number {
    // Weighted combination of metrics
    const weights = {
      coverage: 0.4,
      preference: 0.3,
      balance: 0.2,
      constraints: 0.1,
    };

    const fitness =
      metrics.coverageRate * weights.coverage +
      metrics.preferenceScore * weights.preference +
      metrics.workloadBalance * weights.balance +
      (1 - Math.min(metrics.constraintViolations / 10, 1)) * weights.constraints;

    return fitness;
  }
}