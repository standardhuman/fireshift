/**
 * Zod validation schemas for scheduling API endpoints
 */

import { z } from 'zod';

// Base schemas
const TimeRangeSchema = z.object({
  start: z.string().datetime().transform((str) => new Date(str)),
  end: z.string().datetime().transform((str) => new Date(str))
});

const LeadSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email(),
  teamIds: z.array(z.string()),
  experience: z.number().min(0),
  skills: z.array(z.string()),
  maxShiftsPerWeek: z.number().min(1),
  minRestHoursBetweenShifts: z.number().min(0)
});

const ShiftSchema = z.object({
  id: z.string().min(1),
  teamId: z.string().min(1),
  timeRange: TimeRangeSchema,
  requiredLeads: z.number().min(1),
  minExperience: z.number().min(0).optional(),
  skills: z.array(z.string()).optional(),
  priority: z.number().min(1).max(5)
});

const LeadPreferenceSchema = z.object({
  leadId: z.string().min(1),
  shiftId: z.string().min(1),
  preference: z.number().min(1).max(5),
  isAvailable: z.boolean()
});

const AvailabilitySchema = z.object({
  leadId: z.string().min(1),
  available: z.boolean(),
  timeRange: TimeRangeSchema,
  preferenceLevel: z.number().min(1).max(5).optional()
});

const OptimizationGoalSchema = z.object({
  type: z.enum(['maximize_preferences', 'balance_workload', 'minimize_gaps', 'maximize_coverage']),
  weight: z.number().min(0).max(1)
});

const SchedulingConstraintSchema = z.object({
  type: z.enum(['max_consecutive_shifts', 'min_rest_hours', 'max_weekly_hours', 'required_skills']),
  value: z.union([z.number(), z.array(z.string())])
});

const SchedulingOptionsSchema = z.object({
  algorithm: z.enum(['greedy', 'genetic', 'hybrid']),
  maxIterations: z.number().min(1).max(1000).optional(),
  timeoutMs: z.number().min(1000).max(300000).optional(), // 1 second to 5 minutes
  optimizationGoals: z.array(OptimizationGoalSchema).optional(),
  constraints: z.array(SchedulingConstraintSchema).optional()
});

const SchedulingRequestSchema = z.object({
  shifts: z.array(ShiftSchema).min(1),
  leads: z.array(LeadSchema).min(1),
  preferences: z.array(LeadPreferenceSchema),
  availabilities: z.array(AvailabilitySchema),
  startDate: z.string().datetime().transform((str) => new Date(str)),
  endDate: z.string().datetime().transform((str) => new Date(str))
}).refine((data) => data.startDate < data.endDate, {
  message: "Start date must be before end date",
  path: ["startDate"]
});

// Schedule Generation Request Schema
export const GenerateScheduleRequestSchema = z.object({
  request: SchedulingRequestSchema,
  options: SchedulingOptionsSchema.optional()
});

// Schedule Assignment Schema for validation
const ScheduleAssignmentSchema = z.object({
  shiftId: z.string().min(1),
  leadId: z.string().min(1),
  confidence: z.number().min(0).max(1)
});

const ScheduleMetricsSchema = z.object({
  coverageRate: z.number().min(0).max(1),
  preferenceScore: z.number().min(0).max(1),
  workloadBalance: z.number().min(0).max(1),
  constraintViolations: z.number().min(0)
});

const ScheduleCandidateSchema = z.object({
  assignments: z.array(ScheduleAssignmentSchema),
  fitness: z.number(),
  metrics: ScheduleMetricsSchema
});

// Schedule Validation Request Schema
export const ValidateScheduleRequestSchema = z.object({
  schedule: ScheduleCandidateSchema,
  context: SchedulingRequestSchema
});

// Schedule Optimization Request Schema
export const OptimizeScheduleRequestSchema = z.object({
  currentSchedule: ScheduleCandidateSchema,
  request: SchedulingRequestSchema,
  options: SchedulingOptionsSchema.optional()
});

// Common API Response Schema
export const ApiResponseSchema = z.object({
  success: z.boolean(),
  data: z.any().optional(),
  error: z.string().optional(),
  errors: z.array(z.string()).optional()
});

// Type exports for TypeScript
export type GenerateScheduleRequest = z.infer<typeof GenerateScheduleRequestSchema>;
export type ValidateScheduleRequest = z.infer<typeof ValidateScheduleRequestSchema>;
export type OptimizeScheduleRequest = z.infer<typeof OptimizeScheduleRequestSchema>;
export type SchedulingRequestData = z.infer<typeof SchedulingRequestSchema>;
export type SchedulingOptionsData = z.infer<typeof SchedulingOptionsSchema>;
export type ScheduleCandidateData = z.infer<typeof ScheduleCandidateSchema>;

// Validation helper functions
export function validateGenerateScheduleRequest(data: unknown): {
  success: boolean;
  data?: GenerateScheduleRequest;
  error?: string;
} {
  try {
    const parsed = GenerateScheduleRequestSchema.parse(data);
    return { success: true, data: parsed };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issues = error.issues.map(issue => 
        `${issue.path.join('.')}: ${issue.message}`
      ).join(', ');
      return { success: false, error: `Validation failed: ${issues}` };
    }
    return { success: false, error: 'Unknown validation error' };
  }
}

export function validateValidateScheduleRequest(data: unknown): {
  success: boolean;
  data?: ValidateScheduleRequest;
  error?: string;
} {
  try {
    const parsed = ValidateScheduleRequestSchema.parse(data);
    return { success: true, data: parsed };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issues = error.issues.map(issue => 
        `${issue.path.join('.')}: ${issue.message}`
      ).join(', ');
      return { success: false, error: `Validation failed: ${issues}` };
    }
    return { success: false, error: 'Unknown validation error' };
  }
}

export function validateOptimizeScheduleRequest(data: unknown): {
  success: boolean;
  data?: OptimizeScheduleRequest;
  error?: string;
} {
  try {
    const parsed = OptimizeScheduleRequestSchema.parse(data);
    return { success: true, data: parsed };
  } catch (error) {
    if (error instanceof z.ZodError) {
      const issues = error.issues.map(issue => 
        `${issue.path.join('.')}: ${issue.message}`
      ).join(', ');
      return { success: false, error: `Validation failed: ${issues}` };
    }
    return { success: false, error: 'Unknown validation error' };
  }
}