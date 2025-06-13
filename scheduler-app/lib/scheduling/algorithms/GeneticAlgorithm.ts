import {
  SchedulingContext,
  ScheduleCandidate,
  ScheduleAssignment,
  LeadID,
  ShiftID,
} from '../types/scheduling.types';
import { ScheduleGenerator } from '../core/ScheduleGenerator';
import { GreedyScheduler } from './GreedyScheduler';

interface GeneticAlgorithmConfig {
  populationSize: number;
  eliteSize: number;
  mutationRate: number;
  crossoverRate: number;
  maxGenerations: number;
  convergenceThreshold: number;
  tournamentSize: number;
}

/**
 * Genetic algorithm for schedule optimization
 */
export class GeneticAlgorithm {
  private context: SchedulingContext;
  private config: GeneticAlgorithmConfig;
  private population: ScheduleCandidate[] = [];
  private generationCount: number = 0;
  private bestFitness: number = 0;
  private convergenceCount: number = 0;

  constructor(context: SchedulingContext, config?: Partial<GeneticAlgorithmConfig>) {
    this.context = context;
    this.config = {
      populationSize: 100,
      eliteSize: 10,
      mutationRate: 0.1,
      crossoverRate: 0.8,
      maxGenerations: 100,
      convergenceThreshold: 0.001,
      tournamentSize: 5,
      ...config,
    };
  }

  /**
   * Seed the initial population with existing schedules
   */
  seedPopulation(seeds: ScheduleCandidate[]): void {
    this.population = [...seeds];
  }

  /**
   * Run the genetic algorithm evolution
   */
  async evolve(): Promise<{ best: ScheduleCandidate; alternatives: ScheduleCandidate[] }> {
    // Initialize population if not seeded
    if (this.population.length === 0) {
      this.initializePopulation();
    }

    // Evolution loop
    while (this.generationCount < this.config.maxGenerations) {
      // Sort population by fitness
      this.population.sort((a, b) => b.fitness - a.fitness);

      // Check for convergence
      if (this.checkConvergence()) {
        break;
      }

      // Create new generation
      const newPopulation: ScheduleCandidate[] = [];

      // Keep elite individuals
      newPopulation.push(...this.population.slice(0, this.config.eliteSize));

      // Generate rest of population
      while (newPopulation.length < this.config.populationSize) {
        if (Math.random() < this.config.crossoverRate) {
          // Crossover
          const parent1 = this.tournamentSelection();
          const parent2 = this.tournamentSelection();
          const children = this.crossover(parent1, parent2);
          newPopulation.push(...children);
        } else {
          // Clone a random individual
          const individual = this.tournamentSelection();
          newPopulation.push(this.cloneSchedule(individual));
        }
      }

      // Apply mutations
      for (let i = this.config.eliteSize; i < newPopulation.length; i++) {
        if (Math.random() < this.config.mutationRate) {
          newPopulation[i] = this.mutate(newPopulation[i]);
        }
      }

      // Trim to population size
      this.population = newPopulation.slice(0, this.config.populationSize);
      this.generationCount++;
    }

    // Sort final population
    this.population.sort((a, b) => b.fitness - a.fitness);

    // Return best and alternatives
    return {
      best: this.population[0],
      alternatives: this.population.slice(1, 6), // Top 5 alternatives
    };
  }

  /**
   * Initialize population with random schedules
   */
  private initializePopulation(): void {
    // Add one greedy solution
    const greedyScheduler = new GreedyScheduler(this.context);
    this.population.push(greedyScheduler.generate());

    // Generate random variations
    while (this.population.length < this.config.populationSize) {
      const schedule = this.generateRandomSchedule();
      this.population.push(schedule);
    }
  }

  /**
   * Generate a random schedule
   */
  private generateRandomSchedule(): ScheduleCandidate {
    const assignments: ScheduleAssignment[] = [];
    const leadAssignmentCount = new Map<LeadID, number>();

    // Initialize lead counts
    this.context.request.leads.forEach(lead => {
      leadAssignmentCount.set(lead.id, 0);
    });

    // Randomly assign leads to shifts
    for (const shift of this.context.request.shifts) {
      const availableLeads = this.getAvailableLeadsForShift(shift.id, leadAssignmentCount);
      
      // Shuffle and select required number of leads
      const shuffled = this.shuffle(availableLeads);
      const selected = shuffled.slice(0, shift.requiredLeads);

      for (const leadId of selected) {
        assignments.push({
          shiftId: shift.id,
          leadId,
          confidence: 0.5 + Math.random() * 0.5, // Random confidence 0.5-1.0
        });

        // Update count
        const count = leadAssignmentCount.get(leadId) || 0;
        leadAssignmentCount.set(leadId, count + 1);
      }
    }

    // Calculate metrics and fitness
    const metrics = ScheduleGenerator.calculateMetrics(assignments, this.context);
    const fitness = this.calculateFitness(assignments, metrics);

    return {
      assignments,
      fitness,
      metrics,
    };
  }

  /**
   * Get available leads for a shift
   */
  private getAvailableLeadsForShift(
    shiftId: ShiftID,
    assignmentCount: Map<LeadID, number>
  ): LeadID[] {
    const availableLeads: LeadID[] = [];

    for (const lead of this.context.request.leads) {
      // Check availability
      const isAvailable = this.context.leadAvailabilityMap
        .get(lead.id)
        ?.get(shiftId) || false;

      if (!isAvailable) continue;

      // Check max shifts
      const currentCount = assignmentCount.get(lead.id) || 0;
      if (currentCount >= lead.maxShiftsPerWeek) continue;

      availableLeads.push(lead.id);
    }

    return availableLeads;
  }

  /**
   * Tournament selection
   */
  private tournamentSelection(): ScheduleCandidate {
    const tournament: ScheduleCandidate[] = [];
    
    for (let i = 0; i < this.config.tournamentSize; i++) {
      const randomIndex = Math.floor(Math.random() * this.population.length);
      tournament.push(this.population[randomIndex]);
    }

    return tournament.reduce((best, current) => 
      current.fitness > best.fitness ? current : best
    );
  }

  /**
   * Crossover two parent schedules
   */
  private crossover(
    parent1: ScheduleCandidate,
    parent2: ScheduleCandidate
  ): ScheduleCandidate[] {
    // Create assignment maps for easy lookup
    const parent1Map = new Map<ShiftID, LeadID[]>();
    const parent2Map = new Map<ShiftID, LeadID[]>();

    parent1.assignments.forEach(a => {
      if (!parent1Map.has(a.shiftId)) parent1Map.set(a.shiftId, []);
      parent1Map.get(a.shiftId)!.push(a.leadId);
    });

    parent2.assignments.forEach(a => {
      if (!parent2Map.has(a.shiftId)) parent2Map.set(a.shiftId, []);
      parent2Map.get(a.shiftId)!.push(a.leadId);
    });

    // Create two children using uniform crossover
    const child1Assignments: ScheduleAssignment[] = [];
    const child2Assignments: ScheduleAssignment[] = [];

    for (const shift of this.context.request.shifts) {
      const parent1Leads = parent1Map.get(shift.id) || [];
      const parent2Leads = parent2Map.get(shift.id) || [];

      // Randomly select which parent to inherit from for each shift
      if (Math.random() < 0.5) {
        // Child 1 gets from parent 1, child 2 from parent 2
        parent1Leads.forEach(leadId => {
          child1Assignments.push({
            shiftId: shift.id,
            leadId,
            confidence: 0.7,
          });
        });
        parent2Leads.forEach(leadId => {
          child2Assignments.push({
            shiftId: shift.id,
            leadId,
            confidence: 0.7,
          });
        });
      } else {
        // Child 1 gets from parent 2, child 2 from parent 1
        parent2Leads.forEach(leadId => {
          child1Assignments.push({
            shiftId: shift.id,
            leadId,
            confidence: 0.7,
          });
        });
        parent1Leads.forEach(leadId => {
          child2Assignments.push({
            shiftId: shift.id,
            leadId,
            confidence: 0.7,
          });
        });
      }
    }

    // Repair and evaluate children
    const child1 = this.repairSchedule({ 
      assignments: child1Assignments, 
      fitness: 0, 
      metrics: parent1.metrics 
    });
    const child2 = this.repairSchedule({ 
      assignments: child2Assignments, 
      fitness: 0, 
      metrics: parent2.metrics 
    });

    return [child1, child2];
  }

  /**
   * Mutate a schedule
   */
  private mutate(schedule: ScheduleCandidate): ScheduleCandidate {
    const mutatedAssignments = [...schedule.assignments];

    // Randomly select mutation type
    const mutationType = Math.random();

    if (mutationType < 0.5) {
      // Swap mutation: swap two random assignments
      if (mutatedAssignments.length >= 2) {
        const idx1 = Math.floor(Math.random() * mutatedAssignments.length);
        const idx2 = Math.floor(Math.random() * mutatedAssignments.length);
        
        if (idx1 !== idx2) {
          // Swap lead IDs
          const temp = mutatedAssignments[idx1].leadId;
          mutatedAssignments[idx1] = {
            ...mutatedAssignments[idx1],
            leadId: mutatedAssignments[idx2].leadId,
          };
          mutatedAssignments[idx2] = {
            ...mutatedAssignments[idx2],
            leadId: temp,
          };
        }
      }
    } else {
      // Replacement mutation: replace a random assignment
      if (mutatedAssignments.length > 0) {
        const idx = Math.floor(Math.random() * mutatedAssignments.length);
        const assignment = mutatedAssignments[idx];
        
        // Find alternative leads
        const availableLeads = this.getAvailableLeadsForShift(
          assignment.shiftId,
          new Map()
        );
        
        if (availableLeads.length > 0) {
          const newLeadId = availableLeads[Math.floor(Math.random() * availableLeads.length)];
          mutatedAssignments[idx] = {
            ...assignment,
            leadId: newLeadId,
          };
        }
      }
    }

    // Repair and return
    return this.repairSchedule({
      assignments: mutatedAssignments,
      fitness: 0,
      metrics: schedule.metrics,
    });
  }

  /**
   * Repair a schedule to ensure constraints are met
   */
  private repairSchedule(schedule: ScheduleCandidate): ScheduleCandidate {
    // Remove duplicate assignments and fix constraint violations
    const repaired: ScheduleAssignment[] = [];
    const leadShiftMap = new Map<LeadID, Set<ShiftID>>();
    const shiftLeadMap = new Map<ShiftID, Set<LeadID>>();

    // First pass: remove duplicates and track assignments
    for (const assignment of schedule.assignments) {
      const leadShifts = leadShiftMap.get(assignment.leadId) || new Set();
      const shiftLeads = shiftLeadMap.get(assignment.shiftId) || new Set();

      // Skip if already assigned
      if (leadShifts.has(assignment.shiftId)) continue;

      // Add assignment
      repaired.push(assignment);
      leadShifts.add(assignment.shiftId);
      shiftLeads.add(assignment.leadId);
      leadShiftMap.set(assignment.leadId, leadShifts);
      shiftLeadMap.set(assignment.shiftId, shiftLeads);
    }

    // Second pass: ensure minimum coverage
    for (const shift of this.context.request.shifts) {
      const assignedLeads = shiftLeadMap.get(shift.id)?.size || 0;
      
      if (assignedLeads < shift.requiredLeads) {
        // Try to add more leads
        const availableLeads = this.getAvailableLeadsForShift(shift.id, new Map());
        const unassignedLeads = availableLeads.filter(leadId => 
          !shiftLeadMap.get(shift.id)?.has(leadId)
        );

        const needed = shift.requiredLeads - assignedLeads;
        const toAdd = this.shuffle(unassignedLeads).slice(0, needed);

        for (const leadId of toAdd) {
          repaired.push({
            shiftId: shift.id,
            leadId,
            confidence: 0.6,
          });
        }
      }
    }

    // Calculate metrics and fitness
    const metrics = ScheduleGenerator.calculateMetrics(repaired, this.context);
    const fitness = this.calculateFitness(repaired, metrics);

    return {
      assignments: repaired,
      fitness,
      metrics,
    };
  }

  /**
   * Calculate fitness score for a schedule
   */
  private calculateFitness(assignments: ScheduleAssignment[], metrics: { coverageRate: number; preferenceScore: number; workloadBalance: number; constraintViolations: number; }): number {
    // Base fitness from metrics
    let fitness = 0;

    // Coverage is most important (40%)
    fitness += metrics.coverageRate * 0.4;

    // Preference satisfaction (30%)
    fitness += metrics.preferenceScore * 0.3;

    // Workload balance (20%)
    fitness += metrics.workloadBalance * 0.2;

    // Constraint compliance (10%)
    fitness += (1 - Math.min(metrics.constraintViolations / 10, 1)) * 0.1;

    // Additional penalties
    const leadWorkloads = new Map<LeadID, number>();
    assignments.forEach(a => {
      const count = leadWorkloads.get(a.leadId) || 0;
      leadWorkloads.set(a.leadId, count + 1);
    });

    // Penalty for overworked leads
    let overworkPenalty = 0;
    leadWorkloads.forEach((count, leadId) => {
      const lead = this.context.leadProfileMap.get(leadId);
      if (lead && count > lead.maxShiftsPerWeek) {
        overworkPenalty += (count - lead.maxShiftsPerWeek) * 0.05;
      }
    });

    fitness = Math.max(0, fitness - overworkPenalty);

    return fitness;
  }

  /**
   * Check if algorithm has converged
   */
  private checkConvergence(): boolean {
    const currentBest = this.population[0].fitness;
    
    if (Math.abs(currentBest - this.bestFitness) < this.config.convergenceThreshold) {
      this.convergenceCount++;
    } else {
      this.convergenceCount = 0;
      this.bestFitness = currentBest;
    }

    // Consider converged if fitness hasn't improved for 10 generations
    return this.convergenceCount >= 10;
  }

  /**
   * Clone a schedule candidate
   */
  private cloneSchedule(schedule: ScheduleCandidate): ScheduleCandidate {
    return {
      assignments: schedule.assignments.map(a => ({ ...a })),
      fitness: schedule.fitness,
      metrics: { ...schedule.metrics },
    };
  }

  /**
   * Shuffle an array
   */
  private shuffle<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}