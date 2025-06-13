/**
 * Core scheduling types and interfaces
 */

// Basic types
export type ScheduleID = string;
export type ShiftID = string;
export type LeadID = string;
export type TeamID = string;

export interface TimeRange {
  start: Date;
  end: Date;
}

export interface Availability {
  leadId: LeadID;
  available: boolean;
  timeRange: TimeRange;
  preferenceLevel?: number; // 1-5, where 5 is most preferred
}

// Shift types
export interface Shift {
  id: ShiftID;
  teamId: TeamID;
  timeRange: TimeRange;
  requiredLeads: number;
  minExperience?: number; // minimum years of experience
  skills?: string[]; // required skills
  priority: number; // 1-5, where 5 is highest priority
}

// Lead types
export interface Lead {
  id: LeadID;
  name: string;
  email: string;
  teamIds: TeamID[];
  experience: number; // years of experience
  skills: string[];
  maxShiftsPerWeek: number;
  minRestHoursBetweenShifts: number;
}

// Preference types
export interface LeadPreference {
  leadId: LeadID;
  shiftId: ShiftID;
  preference: number; // 1-5, where 5 is most preferred
  isAvailable: boolean;
}

// Scheduling request and options
export interface SchedulingRequest {
  shifts: Shift[];
  leads: Lead[];
  preferences: LeadPreference[];
  availabilities: Availability[];
  startDate: Date;
  endDate: Date;
}

export interface SchedulingOptions {
  algorithm: 'greedy' | 'genetic' | 'hybrid';
  maxIterations?: number;
  timeoutMs?: number;
  optimizationGoals?: OptimizationGoal[];
  constraints?: SchedulingConstraint[];
}

export interface OptimizationGoal {
  type: 'maximize_preferences' | 'balance_workload' | 'minimize_gaps' | 'maximize_coverage';
  weight: number; // 0-1
}

export interface SchedulingConstraint {
  type: 'max_consecutive_shifts' | 'min_rest_hours' | 'max_weekly_hours' | 'required_skills';
  value: number | string[];
}

// Schedule candidate and results
export interface ScheduleAssignment {
  shiftId: ShiftID;
  leadId: LeadID;
  confidence: number; // 0-1, how confident we are in this assignment
}

export interface ScheduleCandidate {
  assignments: ScheduleAssignment[];
  fitness: number; // overall fitness score
  metrics: ScheduleMetrics;
}

export interface ScheduleMetrics {
  coverageRate: number; // percentage of shifts with required leads
  preferenceScore: number; // average preference satisfaction
  workloadBalance: number; // standard deviation of lead workloads
  constraintViolations: number; // number of constraint violations
}

export interface SchedulingResult {
  success: boolean;
  schedule?: ScheduleCandidate;
  alternativeSchedules?: ScheduleCandidate[];
  metrics?: ScheduleMetrics;
  warnings?: string[];
  errors?: string[];
  executionTime?: number;
}

// Scheduling context for internal use
export interface SchedulingContext {
  request: SchedulingRequest;
  options: SchedulingOptions;
  leadAvailabilityMap: Map<LeadID, Map<ShiftID, boolean>>;
  leadPreferenceMap: Map<LeadID, Map<ShiftID, number>>;
  shiftRequirementsMap: Map<ShiftID, Shift>;
  leadProfileMap: Map<LeadID, Lead>;
}

// Validation types
export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
  warnings: ValidationWarning[];
}

export interface ValidationError {
  field: string;
  message: string;
  severity: 'error';
}

export interface ValidationWarning {
  field: string;
  message: string;
  severity: 'warning';
}