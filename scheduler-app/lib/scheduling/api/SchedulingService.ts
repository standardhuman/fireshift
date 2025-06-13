/**
 * Scheduling Service - Service layer that wraps the core scheduling logic
 * Handles database interactions, caching, and API response formatting
 */

import {
  SchedulingRequest,
  SchedulingOptions,
  SchedulingResult,
  ScheduleCandidate,
  SchedulingContext,
  ValidationResult
} from '../types/scheduling.types';
import { ScheduleGenerator } from '../core/ScheduleGenerator';
import { ConstraintValidator } from '../core/ConstraintValidator';

// API Response types
export interface ScheduleGenerationResponse {
  success: boolean;
  data?: {
    schedule: ScheduleCandidate;
    alternativeSchedules?: ScheduleCandidate[];
    metrics: {
      coverageRate: number;
      preferenceScore: number;
      workloadBalance: number;
      constraintViolations: number;
      executionTime: number;
    };
    warnings?: string[];
  };
  error?: string;
  errors?: string[];
}

export interface ScheduleValidationResponse {
  success: boolean;
  data?: {
    isValid: boolean;
    overallScore: number;
    hardConstraintViolations: number;
    softConstraintViolations: number;
    violations: Array<{
      constraintName: string;
      severity: 'error' | 'warning';
      message: string;
      cost: number;
      affectedLeads?: string[];
      affectedShifts?: string[];
      suggestions?: string[];
    }>;
    suggestions: string[];
    executionTime: number;
  };
  error?: string;
}

export interface ScheduleOptimizationResponse {
  success: boolean;
  data?: {
    originalSchedule: ScheduleCandidate;
    optimizedSchedule: ScheduleCandidate;
    improvementMetrics: {
      coverageImprovement: number;
      preferenceImprovement: number;
      workloadBalanceImprovement: number;
      constraintViolationReduction: number;
    };
    executionTime: number;
    iterations: number;
  };
  error?: string;
}

// Cache interface for performance optimization
interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

export class SchedulingService {
  private generator: ScheduleGenerator;
  private validator: ConstraintValidator;
  private cache: Map<string, CacheEntry<unknown>>;
  private readonly DEFAULT_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor() {
    this.generator = new ScheduleGenerator();
    this.validator = new ConstraintValidator();
    this.cache = new Map();
  }

  /**
   * Generate a new schedule based on the provided request
   */
  async generateSchedule(
    request: SchedulingRequest,
    options: SchedulingOptions = { algorithm: 'greedy' }
  ): Promise<ScheduleGenerationResponse> {
    try {
      // Check cache first for expensive operations
      const cacheKey = this.generateCacheKey('generate', request, options);
      const cached = this.getFromCache<SchedulingResult>(cacheKey);
      
      if (cached && options.algorithm !== 'genetic') { // Don't cache genetic results as they're non-deterministic
        return this.formatGenerationResponse(cached);
      }

      // Validate input before processing
      const inputValidation = this.validateSchedulingRequest(request);
      if (!inputValidation.isValid) {
        return {
          success: false,
          error: 'Invalid scheduling request',
          errors: inputValidation.errors.map(e => e.message)
        };
      }

      // Generate the schedule
      const result = await this.generator.generateSchedule(request, options);

      // Cache successful results
      if (result.success && result.schedule && options.algorithm !== 'genetic') {
        this.setCache(cacheKey, result);
      }

      return this.formatGenerationResponse(result);

    } catch (error) {
      console.error('Error in generateSchedule:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  /**
   * Validate an existing schedule against constraints
   */
  async validateSchedule(
    schedule: ScheduleCandidate,
    context: SchedulingRequest
  ): Promise<ScheduleValidationResponse> {
    try {
      // Build scheduling context from request
      const schedulingContext = this.buildSchedulingContext(context);
      
      // Validate the schedule
      const validationSummary = await this.validator.validateSchedule(schedule, schedulingContext);

      return {
        success: true,
        data: {
          isValid: validationSummary.isValid,
          overallScore: validationSummary.overallScore,
          hardConstraintViolations: validationSummary.hardConstraintViolations,
          softConstraintViolations: validationSummary.softConstraintViolations,
          violations: validationSummary.worstViolations.map(v => ({
            constraintName: v.constraintName,
            severity: v.severity,
            message: v.message,
            cost: v.cost,
            affectedLeads: v.affectedLeads,
            affectedShifts: v.affectedShifts,
            suggestions: v.suggestions
          })),
          suggestions: validationSummary.suggestions,
          executionTime: validationSummary.executionTime
        }
      };

    } catch (error) {
      console.error('Error in validateSchedule:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  /**
   * Optimize an existing schedule using genetic algorithm
   */
  async optimizeSchedule(
    currentSchedule: ScheduleCandidate,
    request: SchedulingRequest,
    options: SchedulingOptions = { algorithm: 'genetic' }
  ): Promise<ScheduleOptimizationResponse> {
    try {
      // Force genetic algorithm for optimization
      const optimizationOptions: SchedulingOptions = {
        ...options,
        algorithm: 'genetic',
        maxIterations: options.maxIterations || 100
      };

      // Generate improved schedule
      const result = await this.generator.generateSchedule(request, optimizationOptions);

      if (!result.success || !result.schedule) {
        return {
          success: false,
          error: result.errors?.join(', ') || 'Failed to optimize schedule'
        };
      }

      // Calculate improvement metrics
      const improvementMetrics = this.calculateImprovementMetrics(
        currentSchedule,
        result.schedule
      );

      return {
        success: true,
        data: {
          originalSchedule: currentSchedule,
          optimizedSchedule: result.schedule,
          improvementMetrics,
          executionTime: result.executionTime || 0,
          iterations: optimizationOptions.maxIterations || 100
        }
      };

    } catch (error) {
      console.error('Error in optimizeSchedule:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  /**
   * Clear the cache
   */
  clearCache(): void {
    this.cache.clear();
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { size: number; hitRate?: number } {
    return {
      size: this.cache.size
    };
  }

  // Private helper methods

  private validateSchedulingRequest(request: SchedulingRequest): ValidationResult {
    const errors: Array<{ field: string; message: string; severity: 'error' }> = [];
    const warnings: Array<{ field: string; message: string; severity: 'warning' }> = [];

    // Basic validation
    if (!request.shifts || request.shifts.length === 0) {
      errors.push({ field: 'shifts', message: 'No shifts provided', severity: 'error' });
    }

    if (!request.leads || request.leads.length === 0) {
      errors.push({ field: 'leads', message: 'No leads provided', severity: 'error' });
    }

    if (!request.startDate || !request.endDate) {
      errors.push({ field: 'dateRange', message: 'Start and end dates are required', severity: 'error' });
    } else if (request.startDate >= request.endDate) {
      errors.push({ field: 'dateRange', message: 'Start date must be before end date', severity: 'error' });
    }

    // Validate data integrity
    if (request.preferences) {
      const invalidPreferences = request.preferences.filter(pref => 
        !request.leads.some(lead => lead.id === pref.leadId) ||
        !request.shifts.some(shift => shift.id === pref.shiftId)
      );

      if (invalidPreferences.length > 0) {
        errors.push({
          field: 'preferences',
          message: `${invalidPreferences.length} preferences reference non-existent leads or shifts`,
          severity: 'error'
        });
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
      warnings
    };
  }

  private buildSchedulingContext(request: SchedulingRequest): SchedulingContext {
    const options: SchedulingOptions = { algorithm: 'greedy' };
    
    // Build availability map
    const leadAvailabilityMap = new Map();
    request.preferences?.forEach(pref => {
      if (!leadAvailabilityMap.has(pref.leadId)) {
        leadAvailabilityMap.set(pref.leadId, new Map());
      }
      leadAvailabilityMap.get(pref.leadId).set(pref.shiftId, pref.isAvailable);
    });

    // Build preference map
    const leadPreferenceMap = new Map();
    request.preferences?.forEach(pref => {
      if (!leadPreferenceMap.has(pref.leadId)) {
        leadPreferenceMap.set(pref.leadId, new Map());
      }
      leadPreferenceMap.get(pref.leadId).set(pref.shiftId, pref.preference);
    });

    // Build shift requirements map
    const shiftRequirementsMap = new Map();
    request.shifts.forEach(shift => {
      shiftRequirementsMap.set(shift.id, shift);
    });

    // Build lead profile map
    const leadProfileMap = new Map();
    request.leads.forEach(lead => {
      leadProfileMap.set(lead.id, lead);
    });

    return {
      request,
      options,
      leadAvailabilityMap,
      leadPreferenceMap,
      shiftRequirementsMap,
      leadProfileMap
    };
  }

  private formatGenerationResponse(result: SchedulingResult): ScheduleGenerationResponse {
    if (!result.success) {
      return {
        success: false,
        error: result.errors?.join(', ') || 'Schedule generation failed',
        errors: result.errors
      };
    }

    if (!result.schedule) {
      return {
        success: false,
        error: 'No schedule generated'
      };
    }

    return {
      success: true,
      data: {
        schedule: result.schedule,
        alternativeSchedules: result.alternativeSchedules,
        metrics: {
          coverageRate: result.schedule.metrics.coverageRate,
          preferenceScore: result.schedule.metrics.preferenceScore,
          workloadBalance: result.schedule.metrics.workloadBalance,
          constraintViolations: result.schedule.metrics.constraintViolations,
          executionTime: result.executionTime || 0
        },
        warnings: result.warnings
      }
    };
  }

  private calculateImprovementMetrics(
    original: ScheduleCandidate,
    optimized: ScheduleCandidate
  ) {
    return {
      coverageImprovement: optimized.metrics.coverageRate - original.metrics.coverageRate,
      preferenceImprovement: optimized.metrics.preferenceScore - original.metrics.preferenceScore,
      workloadBalanceImprovement: optimized.metrics.workloadBalance - original.metrics.workloadBalance,
      constraintViolationReduction: original.metrics.constraintViolations - optimized.metrics.constraintViolations
    };
  }

  private generateCacheKey(operation: string, request: SchedulingRequest, options: SchedulingOptions): string {
    // Simple hash-like key generation
    const requestHash = JSON.stringify({
      shiftsCount: request.shifts.length,
      leadsCount: request.leads.length,
      preferencesCount: request.preferences?.length || 0,
      startDate: request.startDate.toISOString(),
      endDate: request.endDate.toISOString(),
      algorithm: options.algorithm
    });
    
    return `${operation}_${Buffer.from(requestHash).toString('base64').slice(0, 20)}`;
  }

  private getFromCache<T>(key: string): T | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    const now = Date.now();
    if (now - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data as T;
  }

  private setCache<T>(key: string, data: T, ttl: number = this.DEFAULT_CACHE_TTL): void {
    this.cache.set(key, {
      data: data as unknown,
      timestamp: Date.now(),
      ttl
    });

    // Simple cache cleanup - remove expired entries periodically
    if (this.cache.size > 100) {
      this.cleanupCache();
    }
  }

  private cleanupCache(): void {
    const now = Date.now();
    for (const [key, entry] of this.cache.entries()) {
      if (now - entry.timestamp > entry.ttl) {
        this.cache.delete(key);
      }
    }
  }
}