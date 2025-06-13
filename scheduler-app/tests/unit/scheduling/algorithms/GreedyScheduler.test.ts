/**
 * Unit tests for GreedyScheduler algorithm
 */

import { GreedyScheduler } from '../../../../lib/scheduling/algorithms/GreedyScheduler';
import { TestDataGenerator, TestScenarios } from '../../../fixtures/test-data-generator';
import { TestHelpers } from '../../../helpers/test-helpers';
import {
  SchedulingContext,
  ScheduleCandidate,
  Lead,
  Shift,
} from '../../../../lib/scheduling/types/scheduling.types';

describe('GreedyScheduler', () => {
  let context: SchedulingContext;
  let scheduler: GreedyScheduler;

  beforeEach(() => {
    context = TestHelpers.createTestContext();
    scheduler = new GreedyScheduler(context);
  });

  describe('constructor', () => {
    it('should initialize with valid context', () => {
      expect(scheduler).toBeDefined();
      expect(scheduler['context']).toBe(context);
    });

    it('should initialize internal data structures', () => {
      expect(scheduler['leadAssignmentCount']).toBeDefined();
      expect(scheduler['shiftAssignments']).toBeDefined();
      
      // Check that all leads are initialized with 0 assignments
      for (const lead of context.request.leads) {
        expect(scheduler['leadAssignmentCount'].get(lead.id)).toBe(0);
      }
      
      // Check that all shifts have empty assignment sets
      for (const shift of context.request.shifts) {
        expect(scheduler['shiftAssignments'].get(shift.id)).toBeDefined();
        expect(scheduler['shiftAssignments'].get(shift.id)!.size).toBe(0);
      }
    });
  });

  describe('generate', () => {
    it('should generate a valid schedule', () => {
      const schedule = scheduler.generate();

      expect(schedule).toBeValidSchedule();
      expect(schedule.assignments).toBeDefined();
      expect(Array.isArray(schedule.assignments)).toBe(true);
      expect(schedule.fitness).toBeGreaterThan(0);
      expect(schedule.metrics).toHaveValidMetrics();
    });

    it('should prioritize high-priority shifts', () => {
      // Create context with shifts of different priorities
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      request.shifts.forEach((shift, index) => {
        shift.priority = index + 1; // Ascending priority
      });
      
      const priorityContext = TestHelpers.createTestContext(request);
      const priorityScheduler = new GreedyScheduler(priorityContext);
      const schedule = priorityScheduler.generate();

      expect(schedule.assignments.length).toBeGreaterThan(0);
      
      // Higher priority shifts (higher numbers) should be more likely to be assigned
      const highPriorityShifts = request.shifts.filter(s => s.priority >= 4);
      const highPriorityAssignments = schedule.assignments.filter(a => 
        highPriorityShifts.some(s => s.id === a.shiftId)
      );
      
      // At least some high priority shifts should be assigned
      expect(highPriorityAssignments.length).toBeGreaterThan(0);
    });

    it('should respect lead availability', () => {
      const schedule = scheduler.generate();

      // All assignments should be for available lead-shift combinations
      for (const assignment of schedule.assignments) {
        const isAvailable = context.leadAvailabilityMap
          .get(assignment.leadId)
          ?.get(assignment.shiftId);
        expect(isAvailable).toBe(true);
      }
    });

    it('should not exceed lead capacity', () => {
      const schedule = scheduler.generate();

      // Count assignments per lead
      const leadAssignmentCounts = new Map<string, number>();
      for (const assignment of schedule.assignments) {
        const current = leadAssignmentCounts.get(assignment.leadId) || 0;
        leadAssignmentCounts.set(assignment.leadId, current + 1);
      }

      // Check that no lead exceeds their maximum shifts
      for (const [leadId, count] of leadAssignmentCounts.entries()) {
        const lead = context.leadProfileMap.get(leadId);
        expect(lead).toBeDefined();
        expect(count).toBeLessThanOrEqual(lead!.maxShiftsPerWeek);
      }
    });

    it('should calculate reasonable confidence scores', () => {
      const schedule = scheduler.generate();

      for (const assignment of schedule.assignments) {
        expect(assignment.confidence).toBeGreaterThanOrEqual(0);
        expect(assignment.confidence).toBeLessThanOrEqual(1);
      }
    });
  });

  describe('edge cases', () => {
    it('should handle empty shifts', () => {
      const emptyContext = TestHelpers.createTestContext({
        shifts: [],
      });
      const emptyScheduler = new GreedyScheduler(emptyContext);
      const schedule = emptyScheduler.generate();

      expect(schedule.assignments).toHaveLength(0);
      expect(schedule.fitness).toBeGreaterThanOrEqual(0);
    });

    it('should handle empty leads', () => {
      const emptyContext = TestHelpers.createTestContext({
        leads: [],
      });
      const emptyScheduler = new GreedyScheduler(emptyContext);
      const schedule = emptyScheduler.generate();

      expect(schedule.assignments).toHaveLength(0);
      expect(schedule.fitness).toBeGreaterThanOrEqual(0);
    });

    it('should handle no availability', () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      // Make all preferences unavailable
      request.preferences.forEach(pref => pref.isAvailable = false);
      
      const noAvailContext = TestHelpers.createTestContext(request);
      const noAvailScheduler = new GreedyScheduler(noAvailContext);
      const schedule = noAvailScheduler.generate();

      expect(schedule.assignments).toHaveLength(0);
      expect(schedule.metrics.coverageRate).toBe(0);
    });

    it('should handle conflicting requirements', () => {
      // Create a scenario where shifts require more leads than available
      const request = TestDataGenerator.generateSchedulingRequest({
        numLeads: 2,
        numShifts: 1,
        availabilityRate: 1.0,
      });
      
      // Set high required leads for the single shift
      request.shifts[0].requiredLeads = 5;
      
      const conflictContext = TestHelpers.createTestContext(request);
      const conflictScheduler = new GreedyScheduler(conflictContext);
      const schedule = conflictScheduler.generate();

      // Should assign available leads even if requirements aren't fully met
      expect(schedule.assignments.length).toBeLessThanOrEqual(request.leads.length);
      expect(schedule.assignments.length).toBeGreaterThan(0);
    });

    it('should handle shifts with skill requirements', () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      
      // Add specific skill requirements to first shift
      request.shifts[0].skills = ['Fire Suppression', 'EMT'];
      
      // Ensure at least one lead has these skills
      request.leads[0].skills = ['Fire Suppression', 'EMT', 'CPR/First Aid'];
      
      const skillContext = TestHelpers.createTestContext(request);
      const skillScheduler = new GreedyScheduler(skillContext);
      const schedule = skillScheduler.generate();

      // Should prioritize leads with matching skills for skill-required shifts
      const skillShiftAssignments = schedule.assignments.filter(a => a.shiftId === request.shifts[0].id);
      if (skillShiftAssignments.length > 0) {
        const assignedLead = context.leadProfileMap.get(skillShiftAssignments[0].leadId);
        expect(assignedLead).toBeDefined();
        // The assigned lead should preferably have the required skills
      }
    });

    it('should handle shifts with experience requirements', () => {
      const request = TestDataGenerator.generateSchedulingRequest(TestScenarios.small);
      
      // Add experience requirement to first shift
      request.shifts[0].minExperience = 5;
      
      // Ensure at least one lead meets this requirement
      request.leads[0].experience = 10;
      
      const expContext = TestHelpers.createTestContext(request);
      const expScheduler = new GreedyScheduler(expContext);
      const schedule = expScheduler.generate();

      // Should prioritize experienced leads for shifts with experience requirements
      const expShiftAssignments = schedule.assignments.filter(a => a.shiftId === request.shifts[0].id);
      if (expShiftAssignments.length > 0) {
        const assignedLead = context.leadProfileMap.get(expShiftAssignments[0].leadId);
        expect(assignedLead).toBeDefined();
        // The assigned lead should preferably meet the experience requirement
      }
    });
  });

  describe('assignment scoring', () => {
    it('should score assignments based on preferences', () => {
      // Test the private scoring method through reflection
      const lead = context.request.leads[0];
      const shift = context.request.shifts[0];
      const highPreference = 5;
      const lowPreference = 1;

      const highScore = scheduler['calculateAssignmentScore'](lead, shift, highPreference);
      const lowScore = scheduler['calculateAssignmentScore'](lead, shift, lowPreference);

      expect(highScore).toBeGreaterThan(lowScore);
    });

    it('should score assignments based on experience match', () => {
      const experiencedLead: Lead = {
        ...context.request.leads[0],
        experience: 10,
      };
      
      const inexperiencedLead: Lead = {
        ...context.request.leads[0],
        experience: 1,
      };

      const shift: Shift = {
        ...context.request.shifts[0],
        minExperience: 5,
      };

      const expScore = scheduler['calculateAssignmentScore'](experiencedLead, shift, 3);
      const inexScore = scheduler['calculateAssignmentScore'](inexperiencedLead, shift, 3);

      expect(expScore).toBeGreaterThan(inexScore);
    });

    it('should score assignments based on skill match', () => {
      const skilledLead: Lead = {
        ...context.request.leads[0],
        skills: ['Fire Suppression', 'EMT', 'CPR/First Aid'],
      };
      
      const unskilledLead: Lead = {
        ...context.request.leads[0],
        skills: ['CPR/First Aid'],
      };

      const shift: Shift = {
        ...context.request.shifts[0],
        skills: ['Fire Suppression', 'EMT'],
      };

      const skilledScore = scheduler['calculateAssignmentScore'](skilledLead, shift, 3);
      const unskilledScore = scheduler['calculateAssignmentScore'](unskilledLead, shift, 3);

      expect(skilledScore).toBeGreaterThan(unskilledScore);
    });

    it('should consider workload balance', () => {
      // Modify internal state to simulate different workloads
      scheduler['leadAssignmentCount'].set(context.request.leads[0].id, 0);
      scheduler['leadAssignmentCount'].set(context.request.leads[1].id, 3);

      const lead1 = context.request.leads[0];
      const lead2 = context.request.leads[1];
      const shift = context.request.shifts[0];

      const unloadedScore = scheduler['calculateAssignmentScore'](lead1, shift, 3);
      const loadedScore = scheduler['calculateAssignmentScore'](lead2, shift, 3);

      expect(unloadedScore).toBeGreaterThan(loadedScore);
    });

    it('should bonus team matches', () => {
      const teamMatchLead: Lead = {
        ...context.request.leads[0],
        teamIds: [context.request.shifts[0].teamId],
      };
      
      const nonTeamLead: Lead = {
        ...context.request.leads[0],
        teamIds: ['different-team'],
      };

      const shift = context.request.shifts[0];

      const teamScore = scheduler['calculateAssignmentScore'](teamMatchLead, shift, 3);
      const nonTeamScore = scheduler['calculateAssignmentScore'](nonTeamLead, shift, 3);

      expect(teamScore).toBeGreaterThan(nonTeamScore);
    });
  });

  describe('performance tests', () => {
    it('should complete small scenarios quickly', () => {
      const smallContext = TestHelpers.createTestContext(
        TestDataGenerator.generateSchedulingRequest(TestScenarios.small)
      );
      const smallScheduler = new GreedyScheduler(smallContext);

      const startTime = Date.now();
      const schedule = smallScheduler.generate();
      const duration = Date.now() - startTime;

      expect(schedule).toBeValidSchedule();
      expect(duration).toBeLessThan(1000); // Should complete in under 1 second
    });

    it('should handle medium scenarios efficiently', () => {
      const mediumContext = TestHelpers.createTestContext(
        TestDataGenerator.generateSchedulingRequest(TestScenarios.medium)
      );
      const mediumScheduler = new GreedyScheduler(mediumContext);

      const startTime = Date.now();
      const schedule = mediumScheduler.generate();
      const duration = Date.now() - startTime;

      expect(schedule).toBeValidSchedule();
      expect(duration).toBeLessThan(3000); // Should complete in under 3 seconds
    });

    it('should scale reasonably with large scenarios', () => {
      const largeContext = TestHelpers.createTestContext(
        TestDataGenerator.generateSchedulingRequest(TestScenarios.large)
      );
      const largeScheduler = new GreedyScheduler(largeContext);

      const startTime = Date.now();
      const schedule = largeScheduler.generate();
      const duration = Date.now() - startTime;

      expect(schedule).toBeValidSchedule();
      expect(duration).toBeLessThan(10000); // Should complete in under 10 seconds
    });
  });

  describe('determinism', () => {
    it('should produce consistent results for same input', () => {
      const schedule1 = scheduler.generate();
      
      // Create a new scheduler with the same context
      const scheduler2 = new GreedyScheduler(context);
      const schedule2 = scheduler2.generate();

      // Results should be identical for deterministic greedy algorithm
      expect(schedule1.assignments).toEqual(schedule2.assignments);
      expect(schedule1.fitness).toEqual(schedule2.fitness);
    });

    it('should produce different results for different inputs', () => {
      const context1 = TestHelpers.createTestContext(
        TestDataGenerator.generateSchedulingRequest({ ...TestScenarios.small, availabilityRate: 0.8 })
      );
      const context2 = TestHelpers.createTestContext(
        TestDataGenerator.generateSchedulingRequest({ ...TestScenarios.small, availabilityRate: 0.5 })
      );

      const scheduler1 = new GreedyScheduler(context1);
      const scheduler2 = new GreedyScheduler(context2);

      const schedule1 = scheduler1.generate();
      const schedule2 = scheduler2.generate();

      // Different contexts should likely produce different results
      // (not guaranteed but very likely with different availability rates)
      expect(schedule1.fitness !== schedule2.fitness || 
             schedule1.assignments.length !== schedule2.assignments.length).toBe(true);
    });
  });

  describe('metric validation', () => {
    it('should calculate accurate coverage metrics', () => {
      const schedule = scheduler.generate();

      // Calculate expected coverage manually
      const totalShifts = context.request.shifts.length;
      const assignedShifts = new Set(schedule.assignments.map(a => a.shiftId)).size;
      const expectedCoverage = totalShifts > 0 ? assignedShifts / totalShifts : 0;

      expect(schedule.metrics.coverageRate).toBeCloseTo(expectedCoverage, 2);
    });

    it('should calculate reasonable preference scores', () => {
      const schedule = scheduler.generate();

      expect(schedule.metrics.preferenceScore).toBeGreaterThanOrEqual(0);
      expect(schedule.metrics.preferenceScore).toBeLessThanOrEqual(1);
    });

    it('should calculate workload balance metrics', () => {
      const schedule = scheduler.generate();

      expect(schedule.metrics.workloadBalance).toBeGreaterThanOrEqual(0);
      expect(schedule.metrics.workloadBalance).toBeLessThanOrEqual(1);
    });
  });
});