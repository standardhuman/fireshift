import { ScheduleAssignment, Shift, ShiftLead } from './scheduling';

// Extended types for display purposes
export interface ScheduleDisplayAssignment extends ScheduleAssignment {
  shift?: Shift;
  lead?: ShiftLead;
}

export interface ScheduleDay {
  date: Date;
  assignments: ScheduleDisplayAssignment[];
  shifts: Shift[];
}

export interface ScheduleWeek {
  weekStart: Date;
  weekEnd: Date;
  days: ScheduleDay[];
}

export interface ScheduleMonth {
  monthStart: Date;
  monthEnd: Date;
  weeks: ScheduleWeek[];
}

// Filter and view options
export interface ScheduleFilters {
  dateRange?: {
    start: Date;
    end: Date;
  };
  shiftTypes?: string[];
  leads?: string[];
  positions?: string[];
  showUnassigned?: boolean;
}

export interface ScheduleViewOptions {
  view: 'calendar' | 'list' | 'personal' | 'coverage';
  timeframe: 'daily' | 'weekly' | 'monthly';
  groupBy?: 'date' | 'shift_type' | 'lead' | 'position';
  sortBy?: 'date' | 'shift_type' | 'lead_name' | 'position';
  sortOrder?: 'asc' | 'desc';
}

// Export formats
export interface ExportOptions {
  format: 'csv' | 'pdf' | 'ical';
  includeFields?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  filters?: ScheduleFilters;
  template?: 'compact' | 'detailed' | 'personal';
}

// Color coding for shift types
export const SHIFT_COLORS: Record<string, string> = {
  'Grave': '#4F46E5', // Indigo
  'Morning': '#F59E0B', // Amber
  'Noon': '#10B981', // Emerald
  'Swing': '#DC2626', // Red
  'default': '#6B7280' // Gray
};

// Position colors for visual distinction
export const POSITION_COLORS: Record<string, string> = {
  'Shift Lead A': '#8B5CF6', // Purple
  'Shift Lead B': '#06B6D4', // Cyan
  'default': '#64748B' // Slate
};

// Coverage status types
export type CoverageStatus = 'full' | 'partial' | 'empty' | 'overstaffed';

export interface ShiftCoverage {
  shift: Shift;
  assignments: ScheduleDisplayAssignment[];
  status: CoverageStatus;
  filledPositions: number;
  requiredPositions: number;
  coveragePercentage: number;
}

// Email distribution types
export interface EmailDistributionOptions {
  recipients: {
    leadId: string;
    email: string;
    name: string;
  }[];
  includePersonalSchedule: boolean;
  includeFullSchedule: boolean;
  customMessage?: string;
  format: 'html' | 'pdf_attachment';
}