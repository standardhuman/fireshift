import {
  SchedulingRequest,
  SchedulingOptions,
  SchedulingResult,
  SchedulingContext,
  ValidationResult,
  ValidationError,
  ValidationWarning,
  ScheduleCandidate,
  ScheduleMetrics,
  LeadID,
  ShiftID,
} from '../types/scheduling.types';
import { GreedyScheduler } from '../algorithms/GreedyScheduler';
import { GeneticAlgorithm } from '../algorithms/GeneticAlgorithm';

/**
 * Main orchestrator for the scheduling process
 */
export class ScheduleGenerator {
  private context: SchedulingContext | null = null;

  /**
   * Generate an optimal schedule based on the request and options
   */
  async generateSchedule(
    request: SchedulingRequest,
    options: SchedulingOptions = { algorithm: 'greedy' }
  ): Promise<SchedulingResult> {
    const startTime = Date.now();

    try {
      // Validate the request
      const validation = this.validateRequest(request);
      if (!validation.isValid) {
        return {
          success: false,
          errors: validation.errors.map(e => e.message),
          warnings: validation.warnings.map(w => w.message),
        };
      }

      // Preprocess and build context
      this.context = this.buildContext(request, options);

      // Generate schedule based on algorithm
      let schedule: ScheduleCandidate | null = null;
      let alternativeSchedules: ScheduleCandidate[] = [];

      switch (options.algorithm) {
        case 'greedy':
          schedule = await this.runGreedyAlgorithm();
          break;
        case 'genetic':
          const geneticResult = await this.runGeneticAlgorithm();
          schedule = geneticResult.best;
          alternativeSchedules = geneticResult.alternatives;
          break;
        case 'hybrid':
          // Start with greedy, then optimize with genetic
          const initial = await this.runGreedyAlgorithm();
          const optimized = await this.runGeneticAlgorithm(initial);
          schedule = optimized.best;
          alternativeSchedules = [initial, ...optimized.alternatives];
          break;
        default:
          throw new Error(`Unknown algorithm: ${options.algorithm}`);
      }

      if (!schedule) {
        return {
          success: false,
          errors: ['Failed to generate schedule'],
          executionTime: Date.now() - startTime,
        };
      }

      // Format and return results
      return {
        success: true,
        schedule,
        alternativeSchedules,
        metrics: schedule.metrics,
        warnings: validation.warnings.map(w => w.message),
        executionTime: Date.now() - startTime,
      };
    } catch (error) {
      return {
        success: false,
        errors: [error instanceof Error ? error.message : 'Unknown error'],
        executionTime: Date.now() - startTime,
      };
    }
  }

  /**
   * Validate the scheduling request
   */
  private validateRequest(request: SchedulingRequest): ValidationResult {
    const errors: ValidationError[] = [];
    const warnings: ValidationWarning[] = [];

    // Check if we have shifts and leads
    if (!request.shifts || request.shifts.length === 0) {
      errors.push({
        field: 'shifts',
        message: 'No shifts provided',
        severity: 'error',
      });
    }

    if (!request.leads || request.leads.length === 0) {
      errors.push({
        field: 'leads',
        message: 'No leads provided',
        severity: 'error',
      });
    }

    // Validate date range
    if (request.startDate >= request.endDate) {
      errors.push({
        field: 'dateRange',
        message: 'Start date must be before end date',
        severity: 'error',
      });
    }

    // Check for shifts without any available leads
    const shiftsWithNoLeads = request.shifts.filter(shift => {
      const availableLeads = request.preferences.filter(
        pref => pref.shiftId === shift.id && pref.isAvailable
      );
      return availableLeads.length === 0;
    });

    if (shiftsWithNoLeads.length > 0) {
      warnings.push({
        field: 'coverage',
        message: `${shiftsWithNoLeads.length} shifts have no available leads`,
        severity: 'warning',
      });
    }

    // Check for leads with no availability
    const leadsWithNoAvailability = request.leads.filter(lead => {
      const availabilities = request.preferences.filter(
        pref => pref.leadId === lead.id && pref.isAvailable
      );
      return availabilities.length === 0;
    });

    if (leadsWithNoAvailability.length > 0) {
      warnings.push({
        field: 'leadAvailability',
        message: `${leadsWithNoAvailability.length} leads have no availability`,
        severity: 'warning',
      });
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }

  /**
   * Build the scheduling context from the request
   */
  private buildContext(
    request: SchedulingRequest,
    options: SchedulingOptions
  ): SchedulingContext {
    // Build availability map
    const leadAvailabilityMap = new Map<LeadID, Map<ShiftID, boolean>>();
    request.preferences.forEach(pref => {
      if (!leadAvailabilityMap.has(pref.leadId)) {
        leadAvailabilityMap.set(pref.leadId, new Map());
      }
      leadAvailabilityMap.get(pref.leadId)!.set(pref.shiftId, pref.isAvailable);
    });

    // Build preference map
    const leadPreferenceMap = new Map<LeadID, Map<ShiftID, number>>();
    request.preferences.forEach(pref => {
      if (!leadPreferenceMap.has(pref.leadId)) {
        leadPreferenceMap.set(pref.leadId, new Map());
      }
      leadPreferenceMap.get(pref.leadId)!.set(pref.shiftId, pref.preference);
    });

    // Build shift requirements map
    const shiftRequirementsMap = new Map<ShiftID, typeof request.shifts[0]>();
    request.shifts.forEach(shift => {
      shiftRequirementsMap.set(shift.id, shift);
    });

    // Build lead profile map
    const leadProfileMap = new Map<LeadID, typeof request.leads[0]>();
    request.leads.forEach(lead => {
      leadProfileMap.set(lead.id, lead);
    });

    return {
      request,
      options,
      leadAvailabilityMap,
      leadPreferenceMap,
      shiftRequirementsMap,
      leadProfileMap,
    };
  }

  /**
   * Run the greedy scheduling algorithm
   */
  private async runGreedyAlgorithm(): Promise<ScheduleCandidate> {
    if (!this.context) {
      throw new Error('Context not initialized');
    }

    const scheduler = new GreedyScheduler(this.context);
    return scheduler.generate();
  }

  /**
   * Run the genetic algorithm for optimization
   */
  private async runGeneticAlgorithm(
    initialSchedule?: ScheduleCandidate
  ): Promise<{ best: ScheduleCandidate; alternatives: ScheduleCandidate[] }> {
    if (!this.context) {
      throw new Error('Context not initialized');
    }

    const geneticAlg = new GeneticAlgorithm(this.context);
    
    // If we have an initial schedule, seed the population with it
    if (initialSchedule) {
      geneticAlg.seedPopulation([initialSchedule]);
    }

    return geneticAlg.evolve();
  }

  /**
   * Calculate metrics for a schedule
   */
  static calculateMetrics(
    assignments: ScheduleAssignment[],
    context: SchedulingContext
  ): ScheduleMetrics {
    // Coverage rate
    const totalShifts = context.request.shifts.length;
    const coveredShifts = new Set(assignments.map(a => a.shiftId)).size;
    const coverageRate = totalShifts > 0 ? coveredShifts / totalShifts : 0;

    // Preference score
    let totalPreference = 0;
    let preferenceCount = 0;
    assignments.forEach(assignment => {
      const pref = context.leadPreferenceMap
        .get(assignment.leadId)
        ?.get(assignment.shiftId);
      if (pref !== undefined) {
        totalPreference += pref;
        preferenceCount++;
      }
    });
    const preferenceScore = preferenceCount > 0 ? totalPreference / (preferenceCount * 5) : 0;

    // Workload balance (simplified - just count assignments per lead)
    const leadWorkloads = new Map<LeadID, number>();
    assignments.forEach(assignment => {
      const current = leadWorkloads.get(assignment.leadId) || 0;
      leadWorkloads.set(assignment.leadId, current + 1);
    });
    
    const workloads = Array.from(leadWorkloads.values());
    const avgWorkload = workloads.reduce((a, b) => a + b, 0) / workloads.length;
    const variance = workloads.reduce((sum, w) => sum + Math.pow(w - avgWorkload, 2), 0) / workloads.length;
    const workloadBalance = 1 / (1 + Math.sqrt(variance)); // Normalized to 0-1

    // Constraint violations (simplified for now)
    const constraintViolations = 0;

    return {
      coverageRate,
      preferenceScore,
      workloadBalance,
      constraintViolations,
    };
  }
}