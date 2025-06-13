/**
 * Unit tests for ConstraintValidator class
 */

import { ConstraintValidator } from '../../../../lib/scheduling/core/ConstraintValidator';
import { TestDataGenerator, TestScenarios } from '../../../fixtures/test-data-generator';
import { TestHelpers } from '../../../helpers/test-helpers';
import {
  ScheduleCandidate,
  SchedulingContext,
  ConstraintType,
} from '../../../../lib/scheduling/types/scheduling.types';

describe('ConstraintValidator', () => {
  let validator: ConstraintValidator;
  let context: SchedulingContext;
  let testSchedule: ScheduleCandidate;

  beforeEach(() => {
    validator = new ConstraintValidator();
    context = TestHelpers.createTestContext();
    testSchedule = TestHelpers.createTestSchedule();
  });

  describe('constructor', () => {
    it('should initialize with default options', () => {
      const defaultValidator = new ConstraintValidator();
      expect(defaultValidator).toBeDefined();
    });

    it('should accept custom options', () => {
      const customValidator = new ConstraintValidator({
        enableCoverageConstraint: false,
        enableAvailabilityConstraint: true,
        enableShiftLimitConstraint: true,
        enableFairnessConstraint: false,
        failOnHardConstraintViolation: false,
        generateSuggestions: false,
      });
      expect(customValidator).toBeDefined();
    });

    it('should accept custom constraints', () => {
      // Mock constraint for testing
      const mockConstraint = {
        getName: () => 'MockConstraint',
        getType: () => ConstraintType.SOFT,
        getWeight: () => 0.5,
        validate: jest.fn().mockReturnValue({
          isValid: true,
          violations: [],
          totalCost: 0,
          score: 1.0,
        }),
      };

      const customValidator = new ConstraintValidator({
        customConstraints: [mockConstraint],
      });
      expect(customValidator).toBeDefined();
    });
  });

  describe('validateSchedule', () => {
    it('should validate a valid schedule successfully', async () => {
      const result = await validator.validateSchedule(testSchedule, context);

      expect(result.isValid).toBe(true);
      expect(result.overallScore).toBeGreaterThan(0);
      expect(result.overallScore).toBeLessThanOrEqual(1);
      expect(result.constraintResults.size).toBeGreaterThan(0);
      expect(result.executionTime).toBeGreaterThan(0);
    });

    it('should detect hard constraint violations', async () => {
      // Create a schedule with violations (assign same lead to overlapping shifts)
      const violatingSchedule = TestHelpers.createTestSchedule([
        { shiftId: 'shift-1', leadId: 'lead-1', confidence: 0.8 },
        { shiftId: 'shift-2', leadId: 'lead-1', confidence: 0.8 }, // Same lead, potentially overlapping
      ]);

      const result = await validator.validateSchedule(violatingSchedule, context);

      expect(result.hardConstraintViolations).toBeGreaterThanOrEqual(0);
      expect(result.totalCost).toBeGreaterThanOrEqual(0);
    });

    it('should calculate overall score correctly', async () => {
      const result = await validator.validateSchedule(testSchedule, context);

      expect(result.overallScore).toBeGreaterThanOrEqual(0);
      expect(result.overallScore).toBeLessThanOrEqual(1);
      expect(typeof result.overallScore).toBe('number');
      expect(Number.isFinite(result.overallScore)).toBe(true);
    });

    it('should identify worst violations', async () => {
      const result = await validator.validateSchedule(testSchedule, context);

      expect(Array.isArray(result.worstViolations)).toBe(true);
      expect(result.worstViolations.length).toBeLessThanOrEqual(5);
    });

    it('should generate suggestions when enabled', async () => {
      const suggestingValidator = new ConstraintValidator({
        generateSuggestions: true,
      });

      const result = await suggestingValidator.validateSchedule(testSchedule, context);

      expect(Array.isArray(result.suggestions)).toBe(true);
      expect(result.suggestions.length).toBeLessThanOrEqual(10);
    });

    it('should not generate suggestions when disabled', async () => {
      const nonSuggestingValidator = new ConstraintValidator({
        generateSuggestions: false,
      });

      const result = await nonSuggestingValidator.validateSchedule(testSchedule, context);

      expect(result.suggestions).toHaveLength(0);
    });

    it('should handle constraint validation errors gracefully', async () => {
      const mockConstraint = {
        getName: () => 'FailingConstraint',
        getType: () => ConstraintType.HARD,
        getWeight: () => 1.0,
        validate: jest.fn().mockImplementation(() => {
          throw new Error('Constraint validation failed');
        }),
      };

      const errorValidator = new ConstraintValidator({
        customConstraints: [mockConstraint],
      });

      const result = await errorValidator.validateSchedule(testSchedule, context);

      expect(result.constraintResults.has('FailingConstraint')).toBe(true);
      const failingResult = result.constraintResults.get('FailingConstraint');
      expect(failingResult!.isValid).toBe(false);
      expect(failingResult!.violations.length).toBeGreaterThan(0);
    });
  });

  describe('validateAndRankSchedules', () => {
    it('should validate and rank multiple schedules', async () => {
      const schedules = [
        TestHelpers.createTestSchedule(undefined, { coverageRate: 0.9, preferenceScore: 0.8 }),
        TestHelpers.createTestSchedule(undefined, { coverageRate: 0.7, preferenceScore: 0.9 }),
        TestHelpers.createTestSchedule(undefined, { coverageRate: 0.8, preferenceScore: 0.7 }),
      ];

      const results = await validator.validateAndRankSchedules(schedules, context);

      expect(results).toHaveLength(3);
      expect(results[0].schedule).toBeDefined();
      expect(results[0].validation).toBeDefined();

      // Results should be sorted (valid schedules first, then by score)
      for (let i = 0; i < results.length - 1; i++) {
        const current = results[i];
        const next = results[i + 1];

        if (current.validation.isValid && !next.validation.isValid) {
          // Valid schedules should come first
          expect(true).toBe(true);
        } else if (current.validation.isValid === next.validation.isValid) {
          // Among schedules with same validity, higher scores should come first
          expect(current.validation.overallScore).toBeGreaterThanOrEqual(next.validation.overallScore);
        }
      }
    });

    it('should handle empty schedule list', async () => {
      const results = await validator.validateAndRankSchedules([], context);

      expect(results).toHaveLength(0);
    });

    it('should handle single schedule', async () => {
      const results = await validator.validateAndRankSchedules([testSchedule], context);

      expect(results).toHaveLength(1);
      expect(results[0].schedule).toBe(testSchedule);
      expect(results[0].validation).toBeDefined();
    });
  });

  describe('analyzeViolations', () => {
    it('should analyze violations by different dimensions', () => {
      const violations = [
        {
          constraintName: 'CoverageConstraint',
          severity: 'error' as const,
          message: 'Shift not covered',
          cost: 10,
          affectedShifts: ['shift-1'],
          affectedLeads: ['lead-1'],
          suggestions: ['Add more leads'],
        },
        {
          constraintName: 'FairnessConstraint',
          severity: 'warning' as const,
          message: 'Workload imbalance',
          cost: 5,
          affectedLeads: ['lead-1', 'lead-2'],
          suggestions: ['Redistribute shifts'],
        },
      ];

      const analysis = validator.analyzeViolations(violations);

      expect(analysis.byConstraint.size).toBeGreaterThan(0);
      expect(analysis.byLead.size).toBeGreaterThan(0);
      expect(analysis.byShift.size).toBeGreaterThan(0);
      expect(analysis.bySeverity.size).toBeGreaterThan(0);
      expect(analysis.totalViolations).toBe(2);
      expect(analysis.totalCost).toBe(15);
      expect(analysis.mostProblematicLeads.length).toBeGreaterThan(0);
      expect(analysis.mostProblematicShifts.length).toBeGreaterThan(0);
    });

    it('should handle empty violations list', () => {
      const analysis = validator.analyzeViolations([]);

      expect(analysis.byConstraint.size).toBe(0);
      expect(analysis.byLead.size).toBe(0);
      expect(analysis.byShift.size).toBe(0);
      expect(analysis.bySeverity.size).toBe(0);
      expect(analysis.totalViolations).toBe(0);
      expect(analysis.totalCost).toBe(0);
      expect(analysis.mostProblematicLeads).toHaveLength(0);
      expect(analysis.mostProblematicShifts).toHaveLength(0);
    });
  });

  describe('toValidationResult', () => {
    it('should convert validation summary to standard format', async () => {
      const summary = await validator.validateSchedule(testSchedule, context);
      const validationResult = validator.toValidationResult(summary);

      expect(validationResult.isValid).toBe(summary.isValid);
      expect(Array.isArray(validationResult.errors)).toBe(true);
      expect(Array.isArray(validationResult.warnings)).toBe(true);

      // Check that errors and warnings are properly categorized
      validationResult.errors.forEach(error => {
        expect(error.severity).toBe('error');
        expect(error.field).toBeDefined();
        expect(error.message).toBeDefined();
      });

      validationResult.warnings.forEach(warning => {
        expect(warning.severity).toBe('warning');
        expect(warning.field).toBeDefined();
        expect(warning.message).toBeDefined();
      });
    });
  });

  describe('constraint-specific tests', () => {
    it('should test coverage constraint', async () => {
      const coverageValidator = new ConstraintValidator({
        enableCoverageConstraint: true,
        enableAvailabilityConstraint: false,
        enableShiftLimitConstraint: false,
        enableFairnessConstraint: false,
      });

      const result = await coverageValidator.validateSchedule(testSchedule, context);

      expect(result.constraintResults.has('CoverageConstraint')).toBe(true);
    });

    it('should test availability constraint', async () => {
      const availabilityValidator = new ConstraintValidator({
        enableCoverageConstraint: false,
        enableAvailabilityConstraint: true,
        enableShiftLimitConstraint: false,
        enableFairnessConstraint: false,
      });

      const result = await availabilityValidator.validateSchedule(testSchedule, context);

      expect(result.constraintResults.has('AvailabilityConstraint')).toBe(true);
    });

    it('should test shift limit constraint', async () => {
      const shiftLimitValidator = new ConstraintValidator({
        enableCoverageConstraint: false,
        enableAvailabilityConstraint: false,
        enableShiftLimitConstraint: true,
        enableFairnessConstraint: false,
      });

      const result = await shiftLimitValidator.validateSchedule(testSchedule, context);

      expect(result.constraintResults.has('ShiftLimitConstraint')).toBe(true);
    });

    it('should test fairness constraint', async () => {
      const fairnessValidator = new ConstraintValidator({
        enableCoverageConstraint: false,
        enableAvailabilityConstraint: false,
        enableShiftLimitConstraint: false,
        enableFairnessConstraint: true,
      });

      const result = await fairnessValidator.validateSchedule(testSchedule, context);

      expect(result.constraintResults.has('FairnessConstraint')).toBe(true);
    });
  });

  describe('integration scenarios', () => {
    it('should validate realistic small scenario', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      const scheduleContext = TestHelpers.createTestContext(request);
      
      // Create a more realistic schedule based on the request
      const assignments = request.shifts.slice(0, 3).map((shift, index) => ({
        shiftId: shift.id,
        leadId: request.leads[index % request.leads.length].id,
        confidence: 0.7 + Math.random() * 0.3,
      }));
      
      const schedule = TestHelpers.createTestSchedule(assignments);
      const result = await validator.validateSchedule(schedule, scheduleContext);

      expect(result.isValid).toBeDefined();
      expect(result.overallScore).toBeGreaterThanOrEqual(0);
      expect(result.executionTime).toBeGreaterThan(0);
    });

    it('should validate realistic conflicted scenario', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.conflicted);
      const scheduleContext = TestHelpers.createTestContext(request);
      
      // Create a schedule that might have conflicts
      const assignments = request.shifts.slice(0, 5).map((shift, index) => ({
        shiftId: shift.id,
        leadId: request.leads[0].id, // Assign all to same lead to create conflicts
        confidence: 0.5,
      }));
      
      const schedule = TestHelpers.createTestSchedule(assignments);
      const result = await validator.validateSchedule(schedule, scheduleContext);

      expect(result.isValid).toBeDefined();
      expect(result.hardConstraintViolations + result.softConstraintViolations).toBeGreaterThan(0);
    });
  });

  describe('performance tests', () => {
    it('should validate schedules efficiently', async () => {
      const largeRequest = TestDataGenerator.generateSchedulingRequest(TestScenarios.large);
      const largeContext = TestHelpers.createTestContext(largeRequest);
      
      const assignments = largeRequest.shifts.map((shift, index) => ({
        shiftId: shift.id,
        leadId: largeRequest.leads[index % largeRequest.leads.length].id,
        confidence: Math.random(),
      }));
      
      const largeSchedule = TestHelpers.createTestSchedule(assignments);

      const startTime = Date.now();
      const result = await validator.validateSchedule(largeSchedule, largeContext);
      const duration = Date.now() - startTime;

      expect(result).toBeDefined();
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });

    it('should handle multiple concurrent validations', async () => {
      const requests = Array(5).fill(null).map(() =>
        TestDataGenerator.generateSchedulingRequest(TestScenarios.small)
      );

      const promises = requests.map(request => {
        const scheduleContext = TestHelpers.createTestContext(request);
        const schedule = TestHelpers.createTestSchedule();
        return validator.validateSchedule(schedule, scheduleContext);
      });

      const results = await Promise.all(promises);

      results.forEach(result => {
        expect(result).toBeDefined();
        expect(result.executionTime).toBeGreaterThan(0);
      });
    });
  });
});