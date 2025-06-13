// Analytics and reporting types

import { LeadSatisfactionScore, ShiftCoverageStats, PreferenceStats } from './scheduling';

// Dashboard metrics
export interface DashboardMetrics {
  overall_satisfaction: {
    average_score: number;
    total_leads: number;
    satisfied_leads: number; // score > 0
    unsatisfied_leads: number; // score < 0
  };
  coverage_overview: {
    total_shifts: number;
    fully_covered: number;
    partially_covered: number;
    uncovered: number;
    coverage_percentage: number;
  };
  participation: {
    total_leads: number;
    active_leads: number; // submitted preferences
    participation_rate: number;
    average_shifts_per_lead: number;
  };
  preference_submission: {
    total_possible: number;
    submitted: number;
    submission_rate: number;
    last_submission_date?: string;
  };
}

// Time-based analytics
export interface TimeBasedMetrics {
  period: 'daily' | 'weekly' | 'monthly';
  start_date: string;
  end_date: string;
  data_points: {
    date: string;
    satisfaction_score: number;
    coverage_percentage: number;
    shifts_count: number;
  }[];
}

// Lead analytics
export interface LeadAnalytics {
  lead: LeadSatisfactionScore;
  shift_history: {
    shift_id: string;
    shift_type: string;
    start_time: string;
    preference_level: string;
    satisfaction_impact: number;
  }[];
  comparative_rank: number; // rank among all leads by satisfaction
  percentile: number; // percentile in satisfaction distribution
}

// Coverage analytics
export interface CoverageAnalytics {
  by_shift_type: {
    shift_type: string;
    total_positions: number;
    filled_positions: number;
    coverage_percentage: number;
  }[];
  by_time_of_day: {
    hour: number;
    average_coverage: number;
    shift_count: number;
  }[];
  hard_to_fill: ShiftCoverageStats[]; // shifts with < 100% coverage
  over_requested: PreferenceStats[]; // shifts with high preference scores
}

// Preference analytics
export interface PreferenceAnalytics {
  most_preferred: PreferenceStats[];
  least_preferred: PreferenceStats[];
  conflict_analysis: {
    shift_id: string;
    shift_details: string;
    preferred_count: number;
    available_positions: number;
    conflict_ratio: number; // preferred_count / available_positions
  }[];
  submission_patterns: {
    lead_id: string;
    lead_name: string;
    submission_time?: string;
    days_before_deadline?: number;
    preference_distribution: {
      preferred: number;
      neutral: number;
      not_preferred: number;
      not_available: number;
    };
  }[];
}

// Report filters
export interface ReportFilters {
  date_range?: {
    start: Date;
    end: Date;
  };
  shift_types?: string[];
  lead_ids?: string[];
  minimum_satisfaction?: number;
  coverage_status?: 'full' | 'partial' | 'empty';
}

// Export formats for reports
export interface ReportExportData {
  title: string;
  generated_date: string;
  filters_applied: ReportFilters;
  data: any; // Flexible to accommodate different report types
  format: 'csv' | 'pdf' | 'json';
}