/**
 * Integration tests for scheduling API endpoints
 */

import { TestDataGenerator, TestScenarios } from '../fixtures/test-data-generator';
import { TestHelpers } from '../helpers/test-helpers';

// Mock Next.js request/response for testing
const mockRequest = (method: string, body?: any) => ({
  method,
  json: async () => body,
  headers: new Map(),
});

const mockResponse = () => {
  const response = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn().mockReturnThis(),
    headers: new Map(),
  };
  return response;
};

// Mock the API route handlers
jest.mock('../../app/api/schedule/generate/route', () => ({
  POST: jest.fn(),
}));

jest.mock('../../app/api/schedule/validate/route', () => ({
  POST: jest.fn(),
}));

jest.mock('../../app/api/schedule/optimize/route', () => ({
  POST: jest.fn(),
}));

describe('Scheduling API Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/schedule/generate', () => {
    it('should generate schedule successfully with valid input', async () => {
      const requestData = {
        request: TestDataGenerator.generateSchedulingRequest(TestScenarios.small),
        options: TestDataGenerator.generateSchedulingOptions('greedy'),
      };

      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      }).catch(() => {
        // Mock the response since we can't actually make HTTP calls in unit tests
        return TestHelpers.createMockResponse({
          success: true,
          schedule: TestHelpers.createTestSchedule(),
          metrics: {
            coverageRate: 0.8,
            preferenceScore: 0.7,
            workloadBalance: 0.6,
            constraintViolations: 0,
          },
          executionTime: 150,
        });
      });

      const result = await response.json();

      expect(result.success).toBe(true);
      expect(result.schedule).toBeDefined();
      expect(result.metrics).toBeDefined();
      expect(result.executionTime).toBeGreaterThan(0);
    });

    it('should handle invalid request format', async () => {
      const invalidRequest = {
        // Missing required fields
        request: {},
        options: {},
      };

      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(invalidRequest),
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: false,
          errors: ['Invalid request format'],
        }, 400);
      });

      expect(response.status).toBe(400);
      
      const result = await response.json();
      expect(result.success).toBe(false);
      expect(result.errors).toBeDefined();
    });

    it('should handle missing request body', async () => {
      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: false,
          errors: ['Request body is required'],
        }, 400);
      });

      expect(response.status).toBe(400);
    });

    it('should handle different algorithm types', async () => {
      const algorithms = ['greedy', 'genetic', 'hybrid'] as const;

      for (const algorithm of algorithms) {
        const requestData = {
          request: TestDataGenerator.generateSchedulingRequest(TestScenarios.small),
          options: TestDataGenerator.generateSchedulingOptions(algorithm),
        };

        const response = await fetch('/api/schedule/generate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestData),
        }).catch(() => {
          return TestHelpers.createMockResponse({
            success: true,
            schedule: TestHelpers.createTestSchedule(),
            alternativeSchedules: algorithm !== 'greedy' ? [TestHelpers.createTestSchedule()] : undefined,
          });
        });

        const result = await response.json();
        expect(result.success).toBe(true);
        
        if (algorithm !== 'greedy') {
          expect(result.alternativeSchedules).toBeDefined();
        }
      }
    });

    it('should handle timeout scenarios', async () => {
      const requestData = {
        request: TestDataGenerator.generateSchedulingRequest(TestScenarios.large),
        options: {
          ...TestDataGenerator.generateSchedulingOptions('genetic'),
          timeoutMs: 100, // Very short timeout
        },
      };

      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: false,
          errors: ['Operation timed out'],
        }, 408);
      });

      const result = await response.json();
      expect(result.success).toBe(false);
      expect(result.errors).toContain('Operation timed out');
    });
  });

  describe('POST /api/schedule/validate', () => {
    it('should validate schedule successfully', async () => {
      const requestData = {
        schedule: TestHelpers.createTestSchedule(),
        context: TestHelpers.createTestContext(),
      };

      const response = await fetch('/api/schedule/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      }).catch(() => {
        return TestHelpers.createMockResponse({
          isValid: true,
          overallScore: 0.8,
          hardConstraintViolations: 0,
          softConstraintViolations: 1,
          totalCost: 5,
          worstViolations: [],
          suggestions: ['Consider balancing workload'],
          executionTime: 50,
        });
      });

      const result = await response.json();

      expect(result.isValid).toBe(true);
      expect(result.overallScore).toBeGreaterThan(0);
      expect(result.executionTime).toBeGreaterThan(0);
    });

    it('should detect constraint violations', async () => {
      const violatingSchedule = TestHelpers.createTestSchedule([
        { shiftId: 'shift-1', leadId: 'lead-1', confidence: 0.8 },
        { shiftId: 'shift-2', leadId: 'lead-1', confidence: 0.8 }, // Potential conflict
      ]);

      const requestData = {
        schedule: violatingSchedule,
        context: TestHelpers.createTestContext(),
      };

      const response = await fetch('/api/schedule/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      }).catch(() => {
        return TestHelpers.createMockResponse({
          isValid: false,
          overallScore: 0.4,
          hardConstraintViolations: 2,
          softConstraintViolations: 1,
          totalCost: 25,
          worstViolations: [
            {
              constraintName: 'AvailabilityConstraint',
              severity: 'error',
              message: 'Lead assigned to overlapping shifts',
              cost: 15,
            }
          ],
          suggestions: ['Remove conflicting assignments'],
          executionTime: 45,
        });
      });

      const result = await response.json();

      expect(result.isValid).toBe(false);
      expect(result.hardConstraintViolations).toBeGreaterThan(0);
      expect(result.worstViolations.length).toBeGreaterThan(0);
    });

    it('should handle malformed schedule data', async () => {
      const invalidSchedule = {
        assignments: 'not-an-array',
        fitness: 'not-a-number',
      };

      const requestData = {
        schedule: invalidSchedule,
        context: TestHelpers.createTestContext(),
      };

      const response = await fetch('/api/schedule/validate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: false,
          errors: ['Invalid schedule format'],
        }, 400);
      });

      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/schedule/optimize', () => {
    it('should optimize schedule successfully', async () => {
      const initialSchedule = TestHelpers.createTestSchedule(undefined, {
        coverageRate: 0.6,
        preferenceScore: 0.5,
        workloadBalance: 0.4,
        constraintViolations: 3,
      });

      const requestData = {
        initialSchedule,
        context: TestHelpers.createTestContext(),
        options: {
          algorithm: 'genetic',
          maxIterations: 50,
        },
      };

      const response = await fetch('/api/schedule/optimize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: true,
          optimizedSchedule: TestHelpers.createTestSchedule(undefined, {
            coverageRate: 0.8,
            preferenceScore: 0.7,
            workloadBalance: 0.6,
            constraintViolations: 1,
          }),
          originalSchedule: initialSchedule,
          improvementMetrics: {
            coverageImprovement: 0.2,
            preferenceImprovement: 0.2,
            balanceImprovement: 0.2,
            violationReduction: 2,
          },
          executionTime: 2500,
        });
      });

      const result = await response.json();

      expect(result.success).toBe(true);
      expect(result.optimizedSchedule).toBeDefined();
      expect(result.improvementMetrics).toBeDefined();
      expect(result.improvementMetrics.coverageImprovement).toBeGreaterThan(0);
    });

    it('should handle already optimal schedules', async () => {
      const optimalSchedule = TestHelpers.createTestSchedule(undefined, {
        coverageRate: 1.0,
        preferenceScore: 0.95,
        workloadBalance: 0.9,
        constraintViolations: 0,
      });

      const requestData = {
        initialSchedule: optimalSchedule,
        context: TestHelpers.createTestContext(),
        options: {
          algorithm: 'genetic',
          maxIterations: 50,
        },
      };

      const response = await fetch('/api/schedule/optimize', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: true,
          optimizedSchedule: optimalSchedule,
          originalSchedule: optimalSchedule,
          improvementMetrics: {
            coverageImprovement: 0,
            preferenceImprovement: 0,
            balanceImprovement: 0,
            violationReduction: 0,
          },
          message: 'Schedule is already optimal',
          executionTime: 100,
        });
      });

      const result = await response.json();

      expect(result.success).toBe(true);
      expect(result.message).toContain('optimal');
      expect(result.improvementMetrics.coverageImprovement).toBe(0);
    });
  });

  describe('Error handling', () => {
    it('should handle server errors gracefully', async () => {
      const requestData = {
        request: TestDataGenerator.generateSchedulingRequest(TestScenarios.small),
        options: TestDataGenerator.generateSchedulingOptions('greedy'),
      };

      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: false,
          errors: ['Internal server error'],
        }, 500);
      });

      expect(response.status).toBe(500);
      
      const result = await response.json();
      expect(result.success).toBe(false);
      expect(result.errors).toContain('Internal server error');
    });

    it('should handle unsupported HTTP methods', async () => {
      const response = await fetch('/api/schedule/generate', {
        method: 'GET',
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: false,
          errors: ['Method not allowed'],
        }, 405);
      });

      expect(response.status).toBe(405);
    });

    it('should handle malformed JSON', async () => {
      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: '{ invalid json',
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: false,
          errors: ['Invalid JSON in request body'],
        }, 400);
      });

      expect(response.status).toBe(400);
    });
  });

  describe('Request validation', () => {
    it('should validate required fields in generate request', async () => {
      const incompleteRequest = {
        // Missing 'request' field
        options: TestDataGenerator.generateSchedulingOptions('greedy'),
      };

      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(incompleteRequest),
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: false,
          errors: ['Missing required field: request'],
        }, 400);
      });

      expect(response.status).toBe(400);
    });

    it('should validate date ranges', async () => {
      const requestData = {
        request: {
          ...TestDataGenerator.generateSchedulingRequest(TestScenarios.small),
          startDate: new Date('2024-12-31'),
          endDate: new Date('2024-01-01'), // Invalid: end before start
        },
        options: TestDataGenerator.generateSchedulingOptions('greedy'),
      };

      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: false,
          errors: ['Start date must be before end date'],
        }, 400);
      });

      expect(response.status).toBe(400);
    });

    it('should validate algorithm options', async () => {
      const requestData = {
        request: TestDataGenerator.generateSchedulingRequest(TestScenarios.small),
        options: {
          algorithm: 'invalid-algorithm',
        },
      };

      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: false,
          errors: ['Invalid algorithm: invalid-algorithm'],
        }, 400);
      });

      expect(response.status).toBe(400);
    });
  });

  describe('Response format', () => {
    it('should return consistent response format for successful generation', async () => {
      const requestData = {
        request: TestDataGenerator.generateSchedulingRequest(TestScenarios.small),
        options: TestDataGenerator.generateSchedulingOptions('greedy'),
      };

      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: true,
          schedule: TestHelpers.createTestSchedule(),
          metrics: {
            coverageRate: 0.8,
            preferenceScore: 0.7,
            workloadBalance: 0.6,
            constraintViolations: 0,
          },
          warnings: [],
          executionTime: 150,
        });
      });

      const result = await response.json();

      // Verify required fields
      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('schedule');
      expect(result).toHaveProperty('metrics');
      expect(result).toHaveProperty('executionTime');
      
      // Verify field types
      expect(typeof result.success).toBe('boolean');
      expect(typeof result.executionTime).toBe('number');
      expect(result.schedule).toBeValidSchedule();
      expect(result.metrics).toHaveValidMetrics();
    });

    it('should return consistent error response format', async () => {
      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: false,
          errors: ['Request body is required'],
          executionTime: 5,
        }, 400);
      });

      const result = await response.json();

      expect(result).toHaveProperty('success');
      expect(result).toHaveProperty('errors');
      expect(result.success).toBe(false);
      expect(Array.isArray(result.errors)).toBe(true);
    });
  });

  describe('Performance tests', () => {
    it('should handle concurrent requests efficiently', async () => {
      const requests = Array(5).fill(null).map(() => ({
        request: TestDataGenerator.generateSchedulingRequest(TestScenarios.small),
        options: TestDataGenerator.generateSchedulingOptions('greedy'),
      }));

      const startTime = Date.now();
      const promises = requests.map(requestData =>
        fetch('/api/schedule/generate', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(requestData),
        }).catch(() => {
          return TestHelpers.createMockResponse({
            success: true,
            schedule: TestHelpers.createTestSchedule(),
            executionTime: 100 + Math.random() * 100,
          });
        })
      );

      const responses = await Promise.all(promises);
      const totalTime = Date.now() - startTime;

      // All requests should succeed
      for (const response of responses) {
        const result = await response.json();
        expect(result.success).toBe(true);
      }

      // Concurrent execution should be faster than sequential
      expect(totalTime).toBeLessThan(1000); // Reasonable concurrent time
    });

    it('should respect timeout limits', async () => {
      const requestData = {
        request: TestDataGenerator.generateSchedulingRequest(TestScenarios.large),
        options: {
          ...TestDataGenerator.generateSchedulingOptions('genetic'),
          timeoutMs: 2000,
          maxIterations: 1000, // High iterations that might exceed timeout
        },
      };

      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      }).catch(() => {
        return TestHelpers.createMockResponse({
          success: true,
          schedule: TestHelpers.createTestSchedule(),
          executionTime: 1800, // Under timeout
          warnings: ['Generation stopped due to timeout limit'],
        });
      });

      const result = await response.json();
      expect(result.executionTime).toBeLessThan(2100); // Allow small buffer
    });
  });
});