/**
 * Coverage Constraint - Ensures minimum and maximum coverage for each shift
 */

import { 
  Constraint, 
  ConstraintType, 
  ConstraintValidationResult, 
  ConstraintViolation 
} from './base/Constraint';
import { ScheduleCandidate, SchedulingContext, ShiftID, LeadID } from '../types/scheduling.types';

export interface CoverageConstraintOptions {
  allowOverstaffing?: boolean;    // Allow more leads than required
  understaffingPenalty?: number;  // Cost multiplier for understaffing
  overstaffingPenalty?: number;   // Cost multiplier for overstaffing
}

export class CoverageConstraint extends Constraint {
  private readonly options: CoverageConstraintOptions;

  constructor(
    type: ConstraintType = ConstraintType.HARD,
    weight: number = 1.0,
    options: CoverageConstraintOptions = {}
  ) {
    super('Coverage Constraint', type, weight);
    this.options = {
      allowOverstaffing: true,
      understaffingPenalty: 10.0,
      overstaffingPenalty: 2.0,
      ...options
    };
  }

  validate(
    schedule: ScheduleCandidate,
    context: SchedulingContext
  ): ConstraintValidationResult {
    const violations: ConstraintViolation[] = [];
    const shiftCoverage = this.calculateShiftCoverage(schedule, context);

    // Check each shift for coverage violations
    for (const [shiftId, coverage] of shiftCoverage.entries()) {
      const shift = context.shiftRequirementsMap.get(shiftId);
      if (!shift) continue;

      const required = shift.requiredLeads;
      const assigned = coverage.assignedLeads.length;

      // Check understaffing (critical violation)
      if (assigned < required) {
        const shortage = required - assigned;
        violations.push(this.createViolation(
          `Shift ${shiftId} is understaffed: ${assigned}/${required} leads assigned (shortage: ${shortage})`,
          shortage * this.options.understaffingPenalty!,
          'error',
          [shiftId],
          coverage.assignedLeads,
          [
            `Assign ${shortage} more lead(s) to this shift`,
            'Check lead availability during this time period',
            'Consider adjusting shift requirements if flexible'
          ]
        ));
      }

      // Check overstaffing (less critical if allowed)
      if (!this.options.allowOverstaffing && assigned > required) {
        const excess = assigned - required;
        violations.push(this.createViolation(
          `Shift ${shiftId} is overstaffed: ${assigned}/${required} leads assigned (excess: ${excess})`,
          excess * this.options.overstaffingPenalty!,
          'warning',
          [shiftId],
          coverage.assignedLeads,
          [
            `Remove ${excess} lead(s) from this shift`,
            'Reassign excess leads to understaffed shifts',
            'Consider if overstaffing is acceptable for this shift type'
          ]
        ));
      }

      // Check for skills/qualifications if specified
      if (shift.skills && shift.skills.length > 0) {
        const skillViolations = this.validateShiftSkills(shift, coverage.assignedLeads, context);
        violations.push(...skillViolations);
      }

      // Check minimum experience requirements
      if (shift.minExperience && shift.minExperience > 0) {
        const experienceViolations = this.validateShiftExperience(shift, coverage.assignedLeads, context);
        violations.push(...experienceViolations);
      }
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

  private calculateShiftCoverage(
    schedule: ScheduleCandidate,
    context: SchedulingContext
  ): Map<ShiftID, { assignedLeads: LeadID[], skills: string[], totalExperience: number }> {
    const coverage = new Map();

    // Initialize coverage for all shifts
    for (const shiftId of context.shiftRequirementsMap.keys()) {
      coverage.set(shiftId, {
        assignedLeads: [],
        skills: new Set<string>(),
        totalExperience: 0
      });
    }

    // Calculate actual coverage from assignments
    for (const assignment of schedule.assignments) {
      const existing = coverage.get(assignment.shiftId);
      if (existing) {
        existing.assignedLeads.push(assignment.leadId);
        
        const lead = context.leadProfileMap.get(assignment.leadId);
        if (lead) {
          lead.skills.forEach(skill => existing.skills.add(skill));
          existing.totalExperience += lead.experience;
        }
      }
    }

    // Convert skills Set to Array for easier processing
    for (const [shiftId, data] of coverage.entries()) {
      coverage.set(shiftId, {
        ...data,
        skills: Array.from(data.skills)
      });
    }

    return coverage;
  }

  private validateShiftSkills(
    shift: { id: ShiftID; skills?: string[] },
    assignedLeads: LeadID[],
    context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];
    
    if (!shift.skills || shift.skills.length === 0) return violations;

    const availableSkills = new Set<string>();
    const leadSkillMap: Record<LeadID, string[]> = {};

    // Collect all skills from assigned leads
    for (const leadId of assignedLeads) {
      const lead = context.leadProfileMap.get(leadId);
      if (lead) {
        leadSkillMap[leadId] = lead.skills;
        lead.skills.forEach(skill => availableSkills.add(skill));
      }
    }

    // Check for missing required skills
    const missingSkills = shift.skills.filter(skill => !availableSkills.has(skill));
    
    if (missingSkills.length > 0) {
      violations.push(this.createViolation(
        `Shift ${shift.id} missing required skills: ${missingSkills.join(', ')}`,
        missingSkills.length * 5.0, // 5 points per missing skill
        'error',
        [shift.id],
        assignedLeads,
        [
          `Assign leads with skills: ${missingSkills.join(', ')}`,
          'Check if skill requirements can be relaxed for this shift',
          'Consider cross-training leads in required skills'
        ]
      ));
    }

    return violations;
  }

  private validateShiftExperience(
    shift: { id: ShiftID; minExperience?: number },
    assignedLeads: LeadID[],
    context: SchedulingContext
  ): ConstraintViolation[] {
    const violations: ConstraintViolation[] = [];
    
    if (!shift.minExperience || shift.minExperience <= 0) return violations;

    const inexperiencedLeads: LeadID[] = [];
    
    for (const leadId of assignedLeads) {
      const lead = context.leadProfileMap.get(leadId);
      if (lead && lead.experience < shift.minExperience) {
        inexperiencedLeads.push(leadId);
      }
    }

    if (inexperiencedLeads.length > 0) {
      violations.push(this.createViolation(
        `Shift ${shift.id} has ${inexperiencedLeads.length} lead(s) below minimum experience requirement of ${shift.minExperience} years`,
        inexperiencedLeads.length * 3.0, // 3 points per inexperienced lead
        'warning',
        [shift.id],
        inexperiencedLeads,
        [
          `Replace inexperienced leads with those having ${shift.minExperience}+ years experience`,
          'Consider if experience requirement can be reduced for this shift',
          'Pair inexperienced leads with senior leads if possible'
        ]
      ));
    }

    return violations;
  }

  private calculateMaxPossibleCost(context: SchedulingContext): number {
    // Calculate theoretical maximum cost based on worst-case scenarios
    let maxCost = 0;
    
    for (const shift of context.shiftRequirementsMap.values()) {
      // Assume complete understaffing
      maxCost += shift.requiredLeads * this.options.understaffingPenalty!;
      
      // Add skill penalty costs
      if (shift.skills) {
        maxCost += shift.skills.length * 5.0;
      }
      
      // Add experience penalty costs (assume all leads are inexperienced)
      if (shift.minExperience && shift.minExperience > 0) {
        maxCost += shift.requiredLeads * 3.0;
      }
    }
    
    return maxCost;
  }
}