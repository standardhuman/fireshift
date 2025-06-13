/**
 * Performance benchmarks for scheduling algorithms
 */

import { ScheduleGenerator } from '../../lib/scheduling/core/ScheduleGenerator';
import { GreedyScheduler } from '../../lib/scheduling/algorithms/GreedyScheduler';
import { TestDataGenerator, TestScenarios } from '../fixtures/test-data-generator';
import { TestHelpers } from '../helpers/test-helpers';

interface BenchmarkResult {
  algorithm: string;
  scenario: string;
  dataSize: {
    leads: number;
    shifts: number;
    preferences: number;
  };
  executionTime: number;
  memoryUsed: number;
  schedule: {
    assignments: number;
    fitness: number;
    coverageRate: number;
    preferenceScore: number;
  };
}

interface PerformanceMetrics {
  min: number;
  max: number;
  avg: number;
  median: number;
  p95: number;
  p99: number;
}

describe('Algorithm Performance Benchmarks', () => {
  let generator: ScheduleGenerator;
  const benchmarkResults: BenchmarkResult[] = [];

  beforeAll(() => {
    generator = new ScheduleGenerator();
  });

  afterAll(() => {
    // Output benchmark summary
    console.log('\n=== ALGORITHM PERFORMANCE BENCHMARK RESULTS ===\n');
    outputBenchmarkSummary(benchmarkResults);
  });

  describe('Greedy Algorithm Benchmarks', () => {
    const scenarios = [
      { name: 'tiny', leads: 3, shifts: 5 },
      { name: 'small', leads: 10, shifts: 20 },
      { name: 'medium', leads: 25, shifts: 50 },
      { name: 'large', leads: 50, shifts: 100 },
      { name: 'xlarge', leads: 100, shifts: 200 },
    ];

    scenarios.forEach(({ name, leads, shifts }) => {
      it(`should handle ${name} dataset (${leads} leads, ${shifts} shifts) efficiently`, async () => {
        const request = TestDataGenerator.generateSchedulingRequest({
          numLeads: leads,
          numShifts: shifts,
          availabilityRate: 0.7,
        });

        const options = TestDataGenerator.generateSchedulingOptions('greedy');

        const startMemory = process.memoryUsage().heapUsed;
        const startTime = process.hrtime.bigint();

        const result = await generator.generateSchedule(request, options);

        const endTime = process.hrtime.bigint();
        const endMemory = process.memoryUsage().heapUsed;

        const executionTime = Number(endTime - startTime) / 1000000; // Convert to milliseconds
        const memoryUsed = endMemory - startMemory;

        expect(result.success).toBe(true);
        expect(result.schedule).toBeDefined();

        const benchmarkResult: BenchmarkResult = {
          algorithm: 'greedy',
          scenario: name,
          dataSize: {
            leads,
            shifts,
            preferences: request.preferences.length,
          },
          executionTime,
          memoryUsed,
          schedule: {
            assignments: result.schedule!.assignments.length,
            fitness: result.schedule!.fitness,
            coverageRate: result.schedule!.metrics.coverageRate,
            preferenceScore: result.schedule!.metrics.preferenceScore,
          },
        };

        benchmarkResults.push(benchmarkResult);

        // Performance assertions
        const expectedMaxTime = getExpectedMaxTime('greedy', name);
        expect(executionTime).toBeLessThan(expectedMaxTime);

        console.log(`Greedy ${name}: ${executionTime.toFixed(2)}ms, ${(memoryUsed / 1024 / 1024).toFixed(2)}MB`);
      }, 30000);
    });

    it('should scale linearly with data size', async () => {
      const sizes = [10, 20, 40, 80];
      const times: number[] = [];

      for (const size of sizes) {
        const request = TestDataGenerator.generateSchedulingRequest({
          numLeads: Math.floor(size * 0.6),
          numShifts: size,
          availabilityRate: 0.7,
        });

        const startTime = process.hrtime.bigint();
        const result = await generator.generateSchedule(request, { algorithm: 'greedy' });
        const endTime = process.hrtime.bigint();

        const executionTime = Number(endTime - startTime) / 1000000;
        times.push(executionTime);

        expect(result.success).toBe(true);
      }

      // Check that time complexity is reasonable (not exponential)
      for (let i = 1; i < times.length; i++) {
        const ratio = times[i] / times[i - 1];
        const sizeRatio = sizes[i] / sizes[i - 1];
        
        // Time should not grow faster than O(n²)
        expect(ratio).toBeLessThan(sizeRatio * sizeRatio * 1.5);
      }
    });
  });

  describe('Genetic Algorithm Benchmarks', () => {
    const scenarios = [
      { name: 'small', leads: 8, shifts: 15, iterations: 20 },
      { name: 'medium', leads: 15, shifts: 30, iterations: 50 },
      { name: 'large', leads: 25, shifts: 50, iterations: 100 },
    ];

    scenarios.forEach(({ name, leads, shifts, iterations }) => {
      it(`should handle ${name} dataset with genetic optimization`, async () => {
        const request = TestDataGenerator.generateSchedulingRequest({
          numLeads: leads,
          numShifts: shifts,
          availabilityRate: 0.7,
        });

        const options = {
          ...TestDataGenerator.generateSchedulingOptions('genetic'),
          maxIterations: iterations,
        };

        const startMemory = process.memoryUsage().heapUsed;
        const startTime = process.hrtime.bigint();

        const result = await generator.generateSchedule(request, options);

        const endTime = process.hrtime.bigint();
        const endMemory = process.memoryUsage().heapUsed;

        const executionTime = Number(endTime - startTime) / 1000000;
        const memoryUsed = endMemory - startMemory;

        expect(result.success).toBe(true);
        expect(result.schedule).toBeDefined();
        expect(result.alternativeSchedules).toBeDefined();

        const benchmarkResult: BenchmarkResult = {
          algorithm: 'genetic',
          scenario: name,
          dataSize: {
            leads,
            shifts,
            preferences: request.preferences.length,
          },
          executionTime,
          memoryUsed,
          schedule: {
            assignments: result.schedule!.assignments.length,
            fitness: result.schedule!.fitness,
            coverageRate: result.schedule!.metrics.coverageRate,
            preferenceScore: result.schedule!.metrics.preferenceScore,
          },
        };

        benchmarkResults.push(benchmarkResult);

        const expectedMaxTime = getExpectedMaxTime('genetic', name);
        expect(executionTime).toBeLessThan(expectedMaxTime);

        console.log(`Genetic ${name}: ${executionTime.toFixed(2)}ms, ${(memoryUsed / 1024 / 1024).toFixed(2)}MB`);
      }, 60000);
    });
  });

  describe('Hybrid Algorithm Benchmarks', () => {
    const scenarios = [
      { name: 'small', leads: 8, shifts: 15 },
      { name: 'medium', leads: 15, shifts: 30 },
    ];

    scenarios.forEach(({ name, leads, shifts }) => {
      it(`should handle ${name} dataset with hybrid approach`, async () => {
        const request = TestDataGenerator.generateSchedulingRequest({
          numLeads: leads,
          numShifts: shifts,
          availabilityRate: 0.7,
        });

        const options = TestDataGenerator.generateSchedulingOptions('hybrid');

        const startMemory = process.memoryUsage().heapUsed;
        const startTime = process.hrtime.bigint();

        const result = await generator.generateSchedule(request, options);

        const endTime = process.hrtime.bigint();
        const endMemory = process.memoryUsage().heapUsed;

        const executionTime = Number(endTime - startTime) / 1000000;
        const memoryUsed = endMemory - startMemory;

        expect(result.success).toBe(true);
        expect(result.schedule).toBeDefined();

        const benchmarkResult: BenchmarkResult = {
          algorithm: 'hybrid',
          scenario: name,
          dataSize: {
            leads,
            shifts,
            preferences: request.preferences.length,
          },
          executionTime,
          memoryUsed,
          schedule: {
            assignments: result.schedule!.assignments.length,
            fitness: result.schedule!.fitness,
            coverageRate: result.schedule!.metrics.coverageRate,
            preferenceScore: result.schedule!.metrics.preferenceScore,
          },
        };

        benchmarkResults.push(benchmarkResult);

        console.log(`Hybrid ${name}: ${executionTime.toFixed(2)}ms, ${(memoryUsed / 1024 / 1024).toFixed(2)}MB`);
      }, 60000);
    });
  });

  describe('Stress Tests', () => {
    it('should handle concurrent schedule generation', async () => {
      const concurrency = 5;
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      
      const startTime = process.hrtime.bigint();
      
      const promises = Array(concurrency).fill(null).map(() =>
        generator.generateSchedule(request, { algorithm: 'greedy' })
      );

      const results = await Promise.all(promises);
      
      const endTime = process.hrtime.bigint();
      const totalTime = Number(endTime - startTime) / 1000000;

      // All should succeed
      results.forEach(result => {
        expect(result.success).toBe(true);
      });

      // Concurrent execution should be faster than sequential
      const sequentialEstimate = results.reduce((sum, result) => sum + (result.executionTime || 0), 0);
      expect(totalTime).toBeLessThan(sequentialEstimate * 0.8); // Should be at least 20% faster

      console.log(`Concurrent (${concurrency}): ${totalTime.toFixed(2)}ms total, ${sequentialEstimate.toFixed(2)}ms sequential estimate`);
    });

    it('should maintain performance under repeated execution', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      const iterations = 10;
      const times: number[] = [];

      for (let i = 0; i < iterations; i++) {
        const startTime = process.hrtime.bigint();
        const result = await generator.generateSchedule(request, { algorithm: 'greedy' });
        const endTime = process.hrtime.bigint();

        const executionTime = Number(endTime - startTime) / 1000000;
        times.push(executionTime);

        expect(result.success).toBe(true);
      }

      const metrics = calculatePerformanceMetrics(times);
      
      // Performance should be consistent (p99 shouldn't be more than 3x median)
      expect(metrics.p99).toBeLessThan(metrics.median * 3);

      console.log(`Repeated execution metrics: median=${metrics.median.toFixed(2)}ms, p95=${metrics.p95.toFixed(2)}ms, p99=${metrics.p99.toFixed(2)}ms`);
    });
  });

  describe('Memory Usage Tests', () => {
    it('should not leak memory during multiple generations', async () => {
      const initialMemory = process.memoryUsage().heapUsed;
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.medium);

      // Generate multiple schedules
      for (let i = 0; i < 10; i++) {
        const result = await generator.generateSchedule(request, { algorithm: 'greedy' });
        expect(result.success).toBe(true);
        
        // Force garbage collection if available
        if (global.gc) {
          global.gc();
        }
      }

      const finalMemory = process.memoryUsage().heapUsed;
      const memoryIncrease = finalMemory - initialMemory;
      const memoryIncreasePercent = (memoryIncrease / initialMemory) * 100;

      // Memory increase should be reasonable (less than 50%)
      expect(memoryIncreasePercent).toBeLessThan(50);

      console.log(`Memory usage: initial=${(initialMemory / 1024 / 1024).toFixed(2)}MB, final=${(finalMemory / 1024 / 1024).toFixed(2)}MB, increase=${memoryIncreasePercent.toFixed(2)}%`);
    });
  });

  describe('Quality vs Performance Trade-offs', () => {
    it('should show reasonable quality vs time trade-offs', async () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.medium);
      
      // Test different iteration counts for genetic algorithm
      const iterationCounts = [10, 25, 50, 100];
      const results: Array<{ iterations: number; time: number; fitness: number; coverage: number }> = [];

      for (const iterations of iterationCounts) {
        const startTime = process.hrtime.bigint();
        
        const result = await generator.generateSchedule(request, {
          algorithm: 'genetic',
          maxIterations: iterations,
        });
        
        const endTime = process.hrtime.bigint();
        const executionTime = Number(endTime - startTime) / 1000000;

        expect(result.success).toBe(true);
        
        results.push({
          iterations,
          time: executionTime,
          fitness: result.schedule!.fitness,
          coverage: result.schedule!.metrics.coverageRate,
        });
      }

      // More iterations should generally produce better or equal quality
      for (let i = 1; i < results.length; i++) {
        expect(results[i].fitness).toBeGreaterThanOrEqual(results[i - 1].fitness * 0.95); // Allow small variance
        expect(results[i].time).toBeGreaterThan(results[i - 1].time * 0.8); // Should take longer
      }

      console.log('Quality vs Performance trade-offs:');
      results.forEach(r => {
        console.log(`  ${r.iterations} iterations: ${r.time.toFixed(2)}ms, fitness=${r.fitness.toFixed(3)}, coverage=${r.coverage.toFixed(3)}`);
      });
    });
  });
});

// Helper functions

function getExpectedMaxTime(algorithm: string, scenario: string): number {
  const timeouts: Record<string, Record<string, number>> = {
    greedy: {
      tiny: 100,
      small: 500,
      medium: 2000,
      large: 5000,
      xlarge: 15000,
    },
    genetic: {
      small: 5000,
      medium: 15000,
      large: 30000,
    },
    hybrid: {
      small: 6000,
      medium: 20000,
    },
  };

  return timeouts[algorithm]?.[scenario] || 30000;
}

function calculatePerformanceMetrics(values: number[]): PerformanceMetrics {
  const sorted = [...values].sort((a, b) => a - b);
  const len = sorted.length;

  return {
    min: sorted[0],
    max: sorted[len - 1],
    avg: values.reduce((a, b) => a + b, 0) / len,
    median: len % 2 === 0 
      ? (sorted[len / 2 - 1] + sorted[len / 2]) / 2 
      : sorted[Math.floor(len / 2)],
    p95: sorted[Math.floor(len * 0.95)],
    p99: sorted[Math.floor(len * 0.99)],
  };
}

function outputBenchmarkSummary(results: BenchmarkResult[]): void {
  const byAlgorithm = results.reduce((acc, result) => {
    if (!acc[result.algorithm]) {
      acc[result.algorithm] = [];
    }
    acc[result.algorithm].push(result);
    return acc;
  }, {} as Record<string, BenchmarkResult[]>);

  Object.entries(byAlgorithm).forEach(([algorithm, algorithmResults]) => {
    console.log(`\n${algorithm.toUpperCase()} ALGORITHM:`);
    console.log('Scenario | Time (ms) | Memory (MB) | Assignments | Coverage | Fitness');
    console.log('---------|-----------|-------------|-------------|----------|--------');
    
    algorithmResults.forEach(result => {
      console.log(
        `${result.scenario.padEnd(8)} | ` +
        `${result.executionTime.toFixed(2).padStart(9)} | ` +
        `${(result.memoryUsed / 1024 / 1024).toFixed(2).padStart(11)} | ` +
        `${result.schedule.assignments.toString().padStart(11)} | ` +
        `${result.schedule.coverageRate.toFixed(3).padStart(8)} | ` +
        `${result.schedule.fitness.toFixed(3)}`
      );
    });
  });

  // Performance summary
  console.log('\n\nPERFORMANCE SUMMARY:');
  
  Object.entries(byAlgorithm).forEach(([algorithm, algorithmResults]) => {
    const times = algorithmResults.map(r => r.executionTime);
    const metrics = calculatePerformanceMetrics(times);
    
    console.log(`${algorithm}: avg=${metrics.avg.toFixed(2)}ms, p95=${metrics.p95.toFixed(2)}ms, p99=${metrics.p99.toFixed(2)}ms`);
  });
}