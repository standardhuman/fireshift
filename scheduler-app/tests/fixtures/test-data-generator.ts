/**
 * Test data generators for scheduling system tests
 */

import {
  Lead,
  Shift,
  LeadPreference,
  Availability,
  SchedulingRequest,
  SchedulingOptions,
  TimeRange,
  LeadID,
  ShiftID,
  TeamID,
} from '../../lib/scheduling/types/scheduling.types';

export interface TestDataOptions {
  numLeads?: number;
  numShifts?: number;
  numTeams?: number;
  dateRange?: { start: Date; end: Date };
  skillPool?: string[];
  preferenceDistribution?: 'random' | 'normal' | 'skewed';
  availabilityRate?: number; // 0-1, percentage of leads available for each shift
}

export class TestDataGenerator {
  private static skillPool = [
    'Fire Suppression',
    'EMT',
    'Paramedic',
    'Hazmat',
    'Rescue Operations',
    'Driver/Operator',
    'Incident Command',
    'Technical Rescue',
    'Wildland Fire',
    'CPR/First Aid'
  ];

  private static teamNames = [
    'Engine 1',
    'Engine 2', 
    'Ladder 1',
    'Rescue 1',
    'Medic 1',
    'Medic 2',
    'Battalion 1',
    'Hazmat 1'
  ];

  private static firstNames = [
    'John', 'Jane', 'Mike', 'Sarah', 'David', 'Lisa', 'Chris', 'Anna',
    'Robert', 'Emily', 'James', 'Maria', 'William', 'Jennifer', 'Michael',
    'Amanda', 'Richard', 'Jessica', 'Thomas', 'Ashley'
  ];

  private static lastNames = [
    'Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller',
    'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez',
    'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin'
  ];

  /**
   * Generate test leads with realistic data
   */
  static generateLeads(options: TestDataOptions = {}): Lead[] {
    const {
      numLeads = 10,
      skillPool = this.skillPool,
    } = options;

    const leads: Lead[] = [];

    for (let i = 0; i < numLeads; i++) {
      const firstName = this.firstNames[Math.floor(Math.random() * this.firstNames.length)];
      const lastName = this.lastNames[Math.floor(Math.random() * this.lastNames.length)];
      
      leads.push({
        id: `lead-${i + 1}`,
        name: `${firstName} ${lastName}`,
        email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@fireshift.com`,
        teamIds: this.generateTeamIds(1 + Math.floor(Math.random() * 2)), // 1-2 teams
        experience: Math.floor(Math.random() * 20) + 1, // 1-20 years
        skills: this.generateSkills(skillPool, 2 + Math.floor(Math.random() * 4)), // 2-5 skills
        maxShiftsPerWeek: 3 + Math.floor(Math.random() * 3), // 3-5 shifts per week
        minRestHoursBetweenShifts: 8 + Math.floor(Math.random() * 8), // 8-16 hours
      });
    }

    return leads;
  }

  /**
   * Generate test shifts with realistic patterns
   */
  static generateShifts(options: TestDataOptions = {}): Shift[] {
    const {
      numShifts = 15,
      dateRange = {
        start: new Date(),
        end: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 1 week
      },
      skillPool = this.skillPool,
    } = options;

    const shifts: Shift[] = [];
    const shiftPatterns = [
      { name: 'Day', start: 6, duration: 12 },
      { name: 'Night', start: 18, duration: 12 },
      { name: 'Swing', start: 14, duration: 10 },
    ];

    for (let i = 0; i < numShifts; i++) {
      const pattern = shiftPatterns[Math.floor(Math.random() * shiftPatterns.length)];
      const dayOffset = Math.floor(Math.random() * 7); // Random day in the week
      const shiftDate = new Date(dateRange.start.getTime() + dayOffset * 24 * 60 * 60 * 1000);
      
      const startTime = new Date(shiftDate);
      startTime.setHours(pattern.start, 0, 0, 0);
      
      const endTime = new Date(startTime.getTime() + pattern.duration * 60 * 60 * 1000);

      shifts.push({
        id: `shift-${i + 1}`,
        teamId: this.generateTeamIds(1)[0],
        timeRange: {
          start: startTime,
          end: endTime,
        },
        requiredLeads: 2 + Math.floor(Math.random() * 3), // 2-4 leads required
        minExperience: Math.random() > 0.7 ? 2 + Math.floor(Math.random() * 5) : undefined, // 30% have experience requirement
        skills: Math.random() > 0.5 ? this.generateSkills(skillPool, 1 + Math.floor(Math.random() * 2)) : undefined, // 50% have skill requirements
        priority: 1 + Math.floor(Math.random() * 5), // 1-5 priority
      });
    }

    return shifts.sort((a, b) => a.timeRange.start.getTime() - b.timeRange.start.getTime());
  }

  /**
   * Generate lead preferences with realistic distributions
   */
  static generatePreferences(
    leads: Lead[],
    shifts: Shift[],
    options: TestDataOptions = {}
  ): LeadPreference[] {
    const {
      preferenceDistribution = 'normal',
      availabilityRate = 0.7,
    } = options;

    const preferences: LeadPreference[] = [];

    for (const lead of leads) {
      for (const shift of shifts) {
        // Determine availability based on rate
        const isAvailable = Math.random() < availabilityRate;
        
        // Generate preference based on distribution
        let preference: number;
        switch (preferenceDistribution) {
          case 'random':
            preference = Math.floor(Math.random() * 5) + 1;
            break;
          case 'normal':
            preference = Math.max(1, Math.min(5, Math.round(this.generateNormalRandom(3, 1))));
            break;
          case 'skewed':
            preference = Math.random() > 0.3 ? 
              Math.floor(Math.random() * 2) + 1 : // 30% get 1-2
              Math.floor(Math.random() * 3) + 3;   // 70% get 3-5
            break;
          default:
            preference = 3;
        }

        // Adjust preference based on team match
        if (lead.teamIds.includes(shift.teamId)) {
          preference = Math.min(5, preference + 1);
        }

        // Adjust preference based on skill match
        if (shift.skills) {
          const hasRequiredSkills = shift.skills.every(skill => lead.skills.includes(skill));
          if (hasRequiredSkills) {
            preference = Math.min(5, preference + 1);
          } else {
            preference = Math.max(1, preference - 1);
          }
        }

        // Adjust preference based on experience match
        if (shift.minExperience && lead.experience < shift.minExperience) {
          preference = Math.max(1, preference - 2);
        }

        preferences.push({
          leadId: lead.id,
          shiftId: shift.id,
          preference,
          isAvailable,
        });
      }
    }

    return preferences;
  }

  /**
   * Generate availability data
   */
  static generateAvailabilities(
    leads: Lead[],
    shifts: Shift[],
    preferences: LeadPreference[]
  ): Availability[] {
    const availabilities: Availability[] = [];

    for (const preference of preferences) {
      if (preference.isAvailable) {
        availabilities.push({
          leadId: preference.leadId,
          available: true,
          timeRange: {
            start: new Date(shifts.find(s => s.id === preference.shiftId)!.timeRange.start),
            end: new Date(shifts.find(s => s.id === preference.shiftId)!.timeRange.end),
          },
          preferenceLevel: preference.preference,
        });
      }
    }

    return availabilities;
  }

  /**
   * Generate a complete scheduling request
   */
  static generateSchedulingRequest(options: TestDataOptions = {}): SchedulingRequest {
    const leads = this.generateLeads(options);
    const shifts = this.generateShifts(options);
    const preferences = this.generatePreferences(leads, shifts, options);
    const availabilities = this.generateAvailabilities(leads, shifts, preferences);

    return {
      leads,
      shifts,
      preferences,
      availabilities,
      startDate: options.dateRange?.start || new Date(),
      endDate: options.dateRange?.end || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    };
  }

  /**
   * Generate scheduling options for testing
   */
  static generateSchedulingOptions(algorithm: 'greedy' | 'genetic' | 'hybrid' = 'greedy'): SchedulingOptions {
    return {
      algorithm,
      maxIterations: algorithm === 'genetic' ? 100 : undefined,
      timeoutMs: 30000,
      optimizationGoals: [
        { type: 'maximize_coverage', weight: 0.4 },
        { type: 'maximize_preferences', weight: 0.3 },
        { type: 'balance_workload', weight: 0.2 },
        { type: 'minimize_gaps', weight: 0.1 },
      ],
    };
  }

  // Utility methods
  private static generateTeamIds(count: number): TeamID[] {
    const teamIds: TeamID[] = [];
    const shuffled = [...this.teamNames].sort(() => Math.random() - 0.5);
    
    for (let i = 0; i < Math.min(count, shuffled.length); i++) {
      teamIds.push(shuffled[i]);
    }
    
    return teamIds;
  }

  private static generateSkills(skillPool: string[], count: number): string[] {
    const skills = [...skillPool].sort(() => Math.random() - 0.5);
    return skills.slice(0, Math.min(count, skills.length));
  }

  private static generateNormalRandom(mean: number, stdDev: number): number {
    // Box-Muller transform for normal distribution
    const u1 = Math.random();
    const u2 = Math.random();
    const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
    return z0 * stdDev + mean;
  }
}

// Predefined test scenarios
export const TestScenarios = {
  small: {
    numLeads: 5,
    numShifts: 8,
    availabilityRate: 0.8,
    preferenceDistribution: 'normal' as const,
  },
  
  medium: {
    numLeads: 15,
    numShifts: 25,
    availabilityRate: 0.7,
    preferenceDistribution: 'normal' as const,
  },
  
  large: {
    numLeads: 30,
    numShifts: 50,
    availabilityRate: 0.6,
    preferenceDistribution: 'skewed' as const,
  },
  
  conflicted: {
    numLeads: 8,
    numShifts: 20,
    availabilityRate: 0.4, // Low availability creates conflicts
    preferenceDistribution: 'skewed' as const,
  },
  
  balanced: {
    numLeads: 12,
    numShifts: 15,
    availabilityRate: 0.9,
    preferenceDistribution: 'normal' as const,
  },
};