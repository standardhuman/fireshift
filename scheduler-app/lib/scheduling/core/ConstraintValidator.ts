/**
 * Constraint Validator - Orchestrates all constraint validation and provides validation results
 */

import { 
  Constraint, 
  ConstraintType, 
  ConstraintValidationResult, 
  ConstraintViolation 
} from '../constraints/base/Constraint';
import { CoverageConstraint } from '../constraints/CoverageConstraint';
import { AvailabilityConstraint } from '../constraints/AvailabilityConstraint';
import { ShiftLimitConstraint } from '../constraints/ShiftLimitConstraint';
import { FairnessConstraint } from '../constraints/FairnessConstraint';
import { 
  ScheduleCandidate, 
  SchedulingContext, 
  ValidationResult,
  ValidationError,
  ValidationWarning,
  LeadID,
  ShiftID
} from '../types/scheduling.types';

export interface ConstraintValidatorOptions {
  enableCoverageConstraint?: boolean;
  enableAvailabilityConstraint?: boolean;
  enableShiftLimitConstraint?: boolean;
  enableFairnessConstraint?: boolean;
  customConstraints?: Constraint[];
  failOnHardConstraintViolation?: boolean;
  generateSuggestions?: boolean;
}

export interface ValidationSummary {
  isValid: boolean;
  overallScore: number;          // 0-1, weighted average of all constraint scores
  hardConstraintViolations: number;
  softConstraintViolations: number;
  totalCost: number;
  worstViolations: ConstraintViolation[];
  constraintResults: Map<string, ConstraintValidationResult>;
  suggestions: string[];
  executionTime: number;
}

export class ConstraintValidator {
  private readonly constraints: Constraint[];
  private readonly options: ConstraintValidatorOptions;

  constructor(options: ConstraintValidatorOptions = {}) {
    this.options = {
      enableCoverageConstraint: true,
      enableAvailabilityConstraint: true,
      enableShiftLimitConstraint: true,
      enableFairnessConstraint: true,
      customConstraints: [],
      failOnHardConstraintViolation: true,
      generateSuggestions: true,
      ...options
    };

    this.constraints = this.initializeConstraints();
  }

  /**
   * Validates a schedule against all configured constraints
   */
  async validateSchedule(
    schedule: ScheduleCandidate,
    context: SchedulingContext
  ): Promise<ValidationSummary> {
    const startTime = Date.now();
    
    const constraintResults = new Map<string, ConstraintValidationResult>();
    const allViolations: ConstraintViolation[] = [];
    let totalCost = 0;
    let totalWeightedScore = 0;
    let totalWeight = 0;

    // Run each constraint validation
    for (const constraint of this.constraints) {
      try {
        const result = constraint.validate(schedule, context);
        constraintResults.set(constraint.getName(), result);
        
        allViolations.push(...result.violations);
        totalCost += result.totalCost;
        totalWeightedScore += result.score * constraint.getWeight();
        totalWeight += constraint.getWeight();
      } catch (error) {
        // Log constraint validation error but continue with other constraints
        console.error(`Error validating constraint ${constraint.getName()}:`, error);
        
        constraintResults.set(constraint.getName(), {
          isValid: false,
          violations: [{
            constraintName: constraint.getName(),
            severity: 'error',
            message: `Constraint validation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
            cost: 100,
            suggestions: ['Review constraint configuration', 'Check input data validity']
          }],
          totalCost: 100,
          score: 0
        });
      }
    }

    // Calculate overall metrics
    const overallScore = totalWeight > 0 ? totalWeightedScore / totalWeight : 0;
    const hardViolations = allViolations.filter(v => v.severity === 'error');
    const softViolations = allViolations.filter(v => v.severity === 'warning');
    const isValid = this.options.failOnHardConstraintViolation ? 
      hardViolations.length === 0 : 
      true;

    // Identify worst violations for prioritization
    const worstViolations = this.getWorstViolations(allViolations, 5);

    // Generate suggestions
    const suggestions = this.options.generateSuggestions ? 
      this.generateSuggestions(allViolations, constraintResults) : 
      [];

    const executionTime = Date.now() - startTime;

    return {
      isValid,
      overallScore,
      hardConstraintViolations: hardViolations.length,
      softConstraintViolations: softViolations.length,
      totalCost,
      worstViolations,
      constraintResults,
      suggestions,
      executionTime
    };
  }

  /**
   * Validates multiple schedule candidates and ranks them
   */
  async validateAndRankSchedules(
    schedules: ScheduleCandidate[],
    context: SchedulingContext
  ): Promise<Array<{ schedule: ScheduleCandidate; validation: ValidationSummary }>> {
    const results: Array<{ schedule: ScheduleCandidate; validation: ValidationSummary }> = [];

    for (const schedule of schedules) {
      const validation = await this.validateSchedule(schedule, context);
      results.push({ schedule, validation });
    }

    // Sort by validity first, then by overall score, then by total cost
    results.sort((a, b) => {
      if (a.validation.isValid !== b.validation.isValid) {
        return a.validation.isValid ? -1 : 1;
      }
      if (Math.abs(a.validation.overallScore - b.validation.overallScore) > 0.01) {
        return b.validation.overallScore - a.validation.overallScore;
      }
      return a.validation.totalCost - b.validation.totalCost;
    });

    return results;
  }

  /**
   * Provides detailed analysis of constraint violations
   */
  analyzeViolations(violations: ConstraintViolation[]): ViolationAnalysis {
    const byConstraint = new Map<string, ConstraintViolation[]>();
    const byLead = new Map<LeadID, ConstraintViolation[]>();
    const byShift = new Map<ShiftID, ConstraintViolation[]>();
    const bySeverity = new Map<'error' | 'warning', ConstraintViolation[]>();

    // Group violations by different dimensions
    for (const violation of violations) {
      // By constraint
      const constraintViolations = byConstraint.get(violation.constraintName) || [];
      constraintViolations.push(violation);
      byConstraint.set(violation.constraintName, constraintViolations);

      // By severity
      const severityViolations = bySeverity.get(violation.severity) || [];
      severityViolations.push(violation);
      bySeverity.set(violation.severity, severityViolations);

      // By affected leads
      if (violation.affectedLeads) {
        for (const leadId of violation.affectedLeads) {
          const leadViolations = byLead.get(leadId) || [];
          leadViolations.push(violation);
          byLead.set(leadId, leadViolations);
        }
      }

      // By affected shifts
      if (violation.affectedShifts) {
        for (const shiftId of violation.affectedShifts) {
          const shiftViolations = byShift.get(shiftId) || [];
          shiftViolations.push(violation);
          byShift.set(shiftId, shiftViolations);
        }
      }
    }

    return {
      byConstraint,
      byLead,
      byShift,
      bySeverity,
      totalViolations: violations.length,
      totalCost: violations.reduce((sum, v) => sum + v.cost, 0),
      mostProblematicLeads: this.getMostProblematicLeads(byLead),
      mostProblematicShifts: this.getMostProblematicShifts(byShift)
    };
  }

  /**
   * Converts validation results to the standard ValidationResult format
   */
  toValidationResult(summary: ValidationSummary): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    for (const [constraintName, result] of summary.constraintResults.entries()) {
      for (const violation of result.violations) {
        if (violation.severity === 'error') {
          errors.push({
            field: `${constraintName}.${violation.affectedShifts?.[0] || violation.affectedLeads?.[0] || 'general'}`,
            message: violation.message,
            severity: 'error'
          });
        } else {
          warnings.push({
            field: `${constraintName}.${violation.affectedShifts?.[0] || violation.affectedLeads?.[0] || 'general'}`,
            message: violation.message,
            severity: 'warning'
          });
        }
      }
    }

    return {
      isValid: summary.isValid,
      errors,
      warnings
    };
  }

  // Private methods
  private initializeConstraints(): Constraint[] {
    const constraints: Constraint[] = [];

    if (this.options.enableCoverageConstraint) {
      constraints.push(new CoverageConstraint(ConstraintType.HARD, 1.0));
    }

    if (this.options.enableAvailabilityConstraint) {
      constraints.push(new AvailabilityConstraint(ConstraintType.HARD, 1.0));
    }

    if (this.options.enableShiftLimitConstraint) {
      constraints.push(new ShiftLimitConstraint(ConstraintType.HARD, 0.9));
    }

    if (this.options.enableFairnessConstraint) {
      constraints.push(new FairnessConstraint(ConstraintType.SOFT, 0.7));
    }

    // Add any custom constraints
    if (this.options.customConstraints) {
      constraints.push(...this.options.customConstraints);
    }

    return constraints;
  }

  private getWorstViolations(violations: ConstraintViolation[], limit: number): ConstraintViolation[] {
    return violations
      .sort((a, b) => {
        // Sort by severity first (errors before warnings), then by cost
        if (a.severity !== b.severity) {
          return a.severity === 'error' ? -1 : 1;
        }
        return b.cost - a.cost;
      })
      .slice(0, limit);
  }

  private generateSuggestions(
    violations: ConstraintViolation[],
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    _constraintResults: Map<string, ConstraintValidationResult>
  ): string[] {
    const suggestions = new Set<string>();

    // Add suggestions from violations
    for (const violation of violations) {
      if (violation.suggestions) {
        violation.suggestions.forEach(suggestion => suggestions.add(suggestion));
      }
    }

    // Add general suggestions based on overall results
    const hardViolations = violations.filter(v => v.severity === 'error');
    if (hardViolations.length > 0) {
      suggestions.add('Focus on resolving hard constraint violations first');
    }

    const coverageViolations = violations.filter(v => v.constraintName.includes('Coverage'));
    if (coverageViolations.length > 0) {
      suggestions.add('Review shift requirements and lead availability to improve coverage');
    }

    const fairnessViolations = violations.filter(v => v.constraintName.includes('Fairness'));
    if (fairnessViolations.length > 0) {
      suggestions.add('Consider redistributing shifts to improve fairness across leads');
    }

    return Array.from(suggestions).slice(0, 10); // Limit to top 10 suggestions
  }

  private getMostProblematicLeads(
    byLead: Map<LeadID, ConstraintViolation[]>
  ): Array<{ leadId: LeadID; violationCount: number; totalCost: number }> {
    const problematicLeads = Array.from(byLead.entries())
      .map(([leadId, violations]) => ({
        leadId,
        violationCount: violations.length,
        totalCost: violations.reduce((sum, v) => sum + v.cost, 0)
      }))
      .sort((a, b) => b.totalCost - a.totalCost);

    return problematicLeads.slice(0, 5);
  }

  private getMostProblematicShifts(
    byShift: Map<ShiftID, ConstraintViolation[]>
  ): Array<{ shiftId: ShiftID; violationCount: number; totalCost: number }> {
    const problematicShifts = Array.from(byShift.entries())
      .map(([shiftId, violations]) => ({
        shiftId,
        violationCount: violations.length,
        totalCost: violations.reduce((sum, v) => sum + v.cost, 0)
      }))
      .sort((a, b) => b.totalCost - a.totalCost);

    return problematicShifts.slice(0, 5);
  }
}

// Supporting interfaces
export interface ViolationAnalysis {
  byConstraint: Map<string, ConstraintViolation[]>;
  byLead: Map<LeadID, ConstraintViolation[]>;
  byShift: Map<ShiftID, ConstraintViolation[]>;
  bySeverity: Map<'error' | 'warning', ConstraintViolation[]>;
  totalViolations: number;
  totalCost: number;
  mostProblematicLeads: Array<{ leadId: LeadID; violationCount: number; totalCost: number }>;
  mostProblematicShifts: Array<{ shiftId: ShiftID; violationCount: number; totalCost: number }>;
}