/**
 * Abstract base class for all scheduling constraints
 */

import { ScheduleCandidate, SchedulingContext, LeadID, ShiftID } from '../../types/scheduling.types';

export enum ConstraintType {
  HARD = 'hard',    // Must be satisfied, violations make schedule invalid
  SOFT = 'soft'     // Should be satisfied, violations reduce schedule quality
}

export interface ConstraintViolation {
  constraintName: string;
  severity: 'error' | 'warning';
  message: string;
  affectedShifts?: ShiftID[];
  affectedLeads?: LeadID[];
  cost: number;           // Penalty cost for this violation
  suggestions?: string[]; // Suggestions for fixing the violation
}

export interface ConstraintValidationResult {
  isValid: boolean;
  violations: ConstraintViolation[];
  totalCost: number;
  score: number; // 0-1, where 1 is perfect compliance
}

/**
 * Abstract base class that all constraints must extend
 */
export abstract class Constraint {
  protected readonly name: string;
  protected readonly type: ConstraintType;
  protected readonly weight: number; // Importance weight (0-1)

  constructor(name: string, type: ConstraintType, weight: number = 1.0) {
    this.name = name;
    this.type = type;
    this.weight = Math.max(0, Math.min(1, weight)); // Clamp between 0-1
  }

  /**
   * Validates a schedule against this constraint
   */
  abstract validate(
    schedule: ScheduleCandidate,
    context: SchedulingContext
  ): ConstraintValidationResult;

  /**
   * Calculates the cost penalty for constraint violations
   * Higher cost = worse violation
   */
  protected calculateCost(violations: ConstraintViolation[]): number {
    return violations.reduce((total, violation) => total + violation.cost, 0);
  }

  /**
   * Calculates a compliance score (0-1) based on violations
   */
  protected calculateScore(violations: ConstraintViolation[], maxPossibleCost: number): number {
    if (maxPossibleCost === 0) return 1.0;
    
    const totalCost = this.calculateCost(violations);
    return Math.max(0, 1 - (totalCost / maxPossibleCost));
  }

  /**
   * Creates a constraint violation object
   */
  protected createViolation(
    message: string,
    cost: number,
    severity: 'error' | 'warning' = 'error',
    affectedShifts?: ShiftID[],
    affectedLeads?: LeadID[],
    suggestions?: string[]
  ): ConstraintViolation {
    return {
      constraintName: this.name,
      severity,
      message,
      affectedShifts,
      affectedLeads,
      cost: cost * this.weight, // Apply constraint weight
      suggestions
    };
  }

  // Getters
  public getName(): string {
    return this.name;
  }

  public getType(): ConstraintType {
    return this.type;
  }

  public getWeight(): number {
    return this.weight;
  }

  public isHardConstraint(): boolean {
    return this.type === ConstraintType.HARD;
  }

  public isSoftConstraint(): boolean {
    return this.type === ConstraintType.SOFT;
  }
}