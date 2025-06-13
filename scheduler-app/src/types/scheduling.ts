// Core data types based on database schema

export interface ShiftLead {
  id: string;
  name: string;
  required_shifts: number;
  created_at: string;
  updated_at: string;
}

export interface Shift {
  id: string;
  start_time: string;
  end_time: string;
  shift_type: 'Grave' | 'Morning' | 'Noon' | 'Swing';
  positions_available: number;
  created_at: string;
  updated_at: string;
}

export interface Preference {
  id: string;
  user_id: string;
  shift_id: string;
  preference_level: 'Preferred' | 'Neutral' | 'Not Preferred' | 'Not Available';
  created_at: string;
  updated_at: string;
}

export interface ScheduleAssignment {
  id: string;
  shift_id: string;
  user_id: string;
  position?: string; // 'Shift Lead A', 'Shift Lead B', or null
  created_at: string;
  updated_at: string;
}

// Helper types for analytics
export interface LeadSatisfactionScore {
  lead_id: string;
  lead_name: string;
  total_shifts: number;
  preferred_assigned: number;
  neutral_assigned: number;
  not_preferred_assigned: number;
  satisfaction_score: number;
  satisfaction_percentage: number;
}

export interface ShiftCoverageStats {
  shift_id: string;
  shift_type: string;
  start_time: string;
  filled_positions: number;
  required_positions: number;
  coverage_percentage: number;
  is_fully_covered: boolean;
}

export interface PreferenceStats {
  shift_id: string;
  shift_type: string;
  start_time: string;
  preferred_count: number;
  neutral_count: number;
  not_preferred_count: number;
  not_available_count: number;
  preference_score: number; // Higher score = more preferred
}