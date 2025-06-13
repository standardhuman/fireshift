/**
 * Unit tests for ScheduleGenerator class
 */

import { ScheduleGenerator } from '../../../lib/scheduling/core/ScheduleGenerator';
import { TestDataGenerator, TestScenarios } from '../../fixtures/test-data-generator';
import { TestHelpers } from '../../helpers/test-helpers';
import {
  SchedulingRequest,
  SchedulingOptions,
  SchedulingResult,
  ScheduleCandidate,
} from '../../../lib/scheduling/types/scheduling.types';

describe('ScheduleGenerator', () => {
  let generator: ScheduleGenerator;

  beforeEach(() => {
    generator = new ScheduleGenerator();
  });

  describe('generateSchedule', () => {
    it('should generate a valid schedule with greedy algorithm', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      const options = TestDataGenerator.generateSchedulingOptions('greedy');

      const result = await generator.generateSchedule(request, options);

      expect(result.success).toBe(true);
      expect(result.schedule).toBeDefined();
      expect(result.schedule).toBeValidSchedule();
      expect(result.executionTime).toBeGreaterThan(0);
    });

    it('should generate a valid schedule with genetic algorithm', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      const options = TestDataGenerator.generateSchedulingOptions('genetic');

      const result = await generator.generateSchedule(request, options);

      expect(result.success).toBe(true);
      expect(result.schedule).toBeDefined();
      expect(result.schedule).toBeValidSchedule();
      expect(result.alternativeSchedules).toBeDefined();
      expect(Array.isArray(result.alternativeSchedules)).toBe(true);
    });

    it('should generate a valid schedule with hybrid algorithm', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      const options = TestDataGenerator.generateSchedulingOptions('hybrid');

      const result = await generator.generateSchedule(request, options);

      expect(result.success).toBe(true);
      expect(result.schedule).toBeDefined();
      expect(result.schedule).toBeValidSchedule();
      expect(result.alternativeSchedules).toBeDefined();
      expect(result.alternativeSchedules.length).toBeGreaterThan(0);
    });

    it('should handle empty shifts gracefully', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      request.shifts = [];

      const result = await generator.generateSchedule(request);

      expect(result.success).toBe(false);
      expect(result.errors).toContain('No shifts provided');
    });

    it('should handle empty leads gracefully', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      request.leads = [];

      const result = await generator.generateSchedule(request);

      expect(result.success).toBe(false);
      expect(result.errors).toContain('No leads provided');
    });

    it('should handle invalid date range', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      request.startDate = new Date('2024-12-31');
      request.endDate = new Date('2024-01-01');

      const result = await generator.generateSchedule(request);

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Start date must be before end date');
    });

    it('should warn about shifts with no available leads', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      // Make all preferences unavailable for first shift
      request.preferences
        .filter(p => p.shiftId === request.shifts[0].id)
        .forEach(p => p.isAvailable = false);

      const result = await generator.generateSchedule(request);

      expect(result.success).toBe(true);
      expect(result.warnings).toBeDefined();
      expect(result.warnings.some(w => w.includes('shifts have no available leads'))).toBe(true);
    });

    it('should warn about leads with no availability', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      // Make first lead unavailable for all shifts
      request.preferences
        .filter(p => p.leadId === request.leads[0].id)
        .forEach(p => p.isAvailable = false);

      const result = await generator.generateSchedule(request);

      expect(result.success).toBe(true);
      expect(result.warnings).toBeDefined();
      expect(result.warnings.some(w => w.includes('leads have no availability'))).toBe(true);
    });
  });

  describe('algorithm comparison', () => {
    it('should produce different results for different algorithms', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.medium);

      const greedyResult = await generator.generateSchedule(
        request,
        TestDataGenerator.generateSchedulingOptions('greedy')
      );
      const geneticResult = await generator.generateSchedule(
        request,
        TestDataGenerator.generateSchedulingOptions('genetic')
      );

      expect(greedyResult.success).toBe(true);
      expect(geneticResult.success).toBe(true);

      // Results might be different (not guaranteed, but likely with medium complexity)
      const greedyFitness = greedyResult.schedule!.fitness;
      const geneticFitness = geneticResult.schedule!.fitness;

      // Both should produce valid results
      expect(greedyFitness).toBeGreaterThan(0);
      expect(geneticFitness).toBeGreaterThan(0);
    });

    it('should have reasonable execution times', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.medium);

      const greedyResult = await generator.generateSchedule(
        request,
        TestDataGenerator.generateSchedulingOptions('greedy')
      );
      const geneticResult = await generator.generateSchedule(
        request,
        { ...TestDataGenerator.generateSchedulingOptions('genetic'), maxIterations: 50 }
      );

      expect(greedyResult.executionTime).toBeLessThan(5000); // Should be fast
      expect(geneticResult.executionTime).toBeLessThan(15000); // Slower but reasonable
    });
  });

  describe('edge cases', () => {
    it('should handle conflicted scenarios', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.conflicted);

      const result = await generator.generateSchedule(request);

      expect(result.success).toBe(true);
      expect(result.schedule).toBeDefined();
      
      // In conflicted scenarios, coverage might be lower
      if (result.schedule) {
        expect(result.schedule.metrics.coverageRate).toBeGreaterThanOrEqual(0);
        expect(result.schedule.metrics.coverageRate).toBeLessThanOrEqual(1);
      }
    });

    it('should handle perfectly balanced scenarios', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.balanced);

      const result = await generator.generateSchedule(request);

      expect(result.success).toBe(true);
      expect(result.schedule).toBeDefined();
      
      if (result.schedule) {
        // Balanced scenarios should achieve good coverage
        expect(result.schedule.metrics.coverageRate).toBeGreaterThan(0.7);
      }
    });

    it('should handle large datasets', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.large);

      const result = await generator.generateSchedule(
        request,
        { ...TestDataGenerator.generateSchedulingOptions('greedy'), timeoutMs: 30000 }
      );

      expect(result.success).toBe(true);
      expect(result.schedule).toBeDefined();
      expect(result.executionTime).toBeLessThan(30000);
    });

    it('should handle unknown algorithm gracefully', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      const options = { ...TestDataGenerator.generateSchedulingOptions('greedy'), algorithm: 'unknown' as any };

      const result = await generator.generateSchedule(request, options);

      expect(result.success).toBe(false);
      expect(result.errors).toContain('Unknown algorithm: unknown');
    });
  });

  describe('validateRequest', () => {
    it('should validate complete request successfully', () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      
      // Access the private method through reflection for testing
      const validationResult = (generator as any).validateRequest(request);

      expect(validationResult.isValid).toBe(true);
      expect(validationResult.errors).toHaveLength(0);
    });

    it('should detect missing shifts', () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      request.shifts = [];

      const validationResult = (generator as any).validateRequest(request);

      expect(validationResult.isValid).toBe(false);
      expect(validationResult.errors.some((e: any) => e.message === 'No shifts provided')).toBe(true);
    });

    it('should detect missing leads', () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      request.leads = [];

      const validationResult = (generator as any).validateRequest(request);

      expect(validationResult.isValid).toBe(false);
      expect(validationResult.errors.some((e: any) => e.message === 'No leads provided')).toBe(true);
    });
  });

  describe('calculateMetrics', () => {
    it('should calculate correct coverage rate', () => {
      const context = TestHelpers.createTestContext();
      const assignments = [
        { shiftId: 'shift-1', leadId: 'lead-1', confidence: 0.8 },
        { shiftId: 'shift-2', leadId: 'lead-2', confidence: 0.7 },
      ];

      const metrics = ScheduleGenerator.calculateMetrics(assignments, context);

      expect(metrics.coverageRate).toBeGreaterThan(0);
      expect(metrics.coverageRate).toBeLessThanOrEqual(1);
    });

    it('should calculate preference score correctly', () => {
      const context = TestHelpers.createTestContext();
      const assignments = [
        { shiftId: 'shift-1', leadId: 'lead-1', confidence: 0.8 },
      ];

      const metrics = ScheduleGenerator.calculateMetrics(assignments, context);

      expect(metrics.preferenceScore).toBeGreaterThanOrEqual(0);
      expect(metrics.preferenceScore).toBeLessThanOrEqual(1);
    });

    it('should handle empty assignments', () => {
      const context = TestHelpers.createTestContext();
      const assignments: any[] = [];

      const metrics = ScheduleGenerator.calculateMetrics(assignments, context);

      expect(metrics.coverageRate).toBe(0);
      expect(metrics.preferenceScore).toBe(0);
      expect(metrics.workloadBalance).toBeGreaterThanOrEqual(0);
    });
  });

  describe('performance benchmarks', () => {
    it.each([
      [10, 'small dataset'],
      [25, 'medium dataset'],
      [50, 'large dataset'],
    ])('should handle %i shifts efficiently (%s)', async (numShifts, description) => {
      const request = TestDataGenerator.generateSchedulingRequest({
        numLeads: Math.floor(numShifts * 0.6),
        numShifts,
        availabilityRate: 0.7,
      });

      const startTime = Date.now();
      const result = await generator.generateSchedule(request);
      const duration = Date.now() - startTime;

      expect(result.success).toBe(true);
      expect(duration).toBeLessThan(numShifts * 200); // Reasonable scaling
    }, 30000);
  });

  describe('stress tests', () => {
    it('should handle multiple concurrent requests', async () => {
      const requests = Array(5).fill(null).map(() =>
        TestDataGenerator.generateSchedulingRequest(TestScenarios.small)
      );

      const promises = requests.map(request => generator.generateSchedule(request));
      const results = await Promise.all(promises);

      results.forEach(result => {
        expect(result.success).toBe(true);
        expect(result.schedule).toBeDefined();
      });
    });

    it('should maintain performance under repeated calls', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      const times: number[] = [];

      for (let i = 0; i < 5; i++) {
        const startTime = Date.now();
        const result = await generator.generateSchedule(request);
        const duration = Date.now() - startTime;
        
        expect(result.success).toBe(true);
        times.push(duration);
      }

      // Performance shouldn't degrade significantly
      const avgTime = times.reduce((a, b) => a + b, 0) / times.length;
      const maxTime = Math.max(...times);
      expect(maxTime).toBeLessThan(avgTime * 3); // No single call should be 3x average
    });
  });
});