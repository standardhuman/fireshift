// Export service for analytics reports

import { AnalyticsService } from './analytics-service';
import { DashboardMetrics, LeadAnalytics, CoverageAnalytics, PreferenceAnalytics } from '@/types/analytics';
import { LeadSatisfactionScore } from '@/types/scheduling';

export class ExportAnalyticsService {
  static async exportDashboardMetrics(metrics: DashboardMetrics, format: 'csv' | 'json'): Promise<Blob> {
    if (format === 'json') {
      return new Blob([JSON.stringify(metrics, null, 2)], { type: 'application/json' });
    }

    // CSV format
    const rows: string[] = [];
    
    // Headers
    rows.push('Metric,Value');
    
    // Overall satisfaction
    rows.push(`Average Satisfaction Score,${metrics.overall_satisfaction.average_score.toFixed(2)}`);
    rows.push(`Total Leads,${metrics.overall_satisfaction.total_leads}`);
    rows.push(`Satisfied Leads,${metrics.overall_satisfaction.satisfied_leads}`);
    rows.push(`Unsatisfied Leads,${metrics.overall_satisfaction.unsatisfied_leads}`);
    
    // Coverage
    rows.push(`Total Shifts,${metrics.coverage_overview.total_shifts}`);
    rows.push(`Fully Covered Shifts,${metrics.coverage_overview.fully_covered}`);
    rows.push(`Partially Covered Shifts,${metrics.coverage_overview.partially_covered}`);
    rows.push(`Uncovered Shifts,${metrics.coverage_overview.uncovered}`);
    rows.push(`Coverage Percentage,${metrics.coverage_overview.coverage_percentage.toFixed(1)}%`);
    
    // Participation
    rows.push(`Active Leads,${metrics.participation.active_leads}`);
    rows.push(`Participation Rate,${metrics.participation.participation_rate.toFixed(1)}%`);
    rows.push(`Average Shifts per Lead,${metrics.participation.average_shifts_per_lead.toFixed(1)}`);
    
    // Preference submission
    rows.push(`Preference Submission Rate,${metrics.preference_submission.submission_rate.toFixed(1)}%`);
    rows.push(`Total Preferences Submitted,${metrics.preference_submission.submitted}`);
    
    const csv = rows.join('\n');
    return new Blob([csv], { type: 'text/csv' });
  }

  static async exportLeadScores(scores: LeadSatisfactionScore[], format: 'csv' | 'json'): Promise<Blob> {
    if (format === 'json') {
      return new Blob([JSON.stringify(scores, null, 2)], { type: 'application/json' });
    }

    // CSV format
    const rows: string[] = [];
    
    // Headers
    rows.push('Lead Name,Total Shifts,Preferred Assigned,Neutral Assigned,Not Preferred Assigned,Satisfaction Score,Satisfaction Percentage');
    
    // Data rows
    scores.forEach(score => {
      rows.push([
        score.lead_name,
        score.total_shifts,
        score.preferred_assigned,
        score.neutral_assigned,
        score.not_preferred_assigned,
        score.satisfaction_score,
        score.satisfaction_percentage.toFixed(1)
      ].join(','));
    });
    
    const csv = rows.join('\n');
    return new Blob([csv], { type: 'text/csv' });
  }

  static async exportCoverageAnalytics(coverage: CoverageAnalytics, format: 'csv' | 'json'): Promise<Blob> {
    if (format === 'json') {
      return new Blob([JSON.stringify(coverage, null, 2)], { type: 'application/json' });
    }

    // CSV format
    const rows: string[] = [];
    
    // Coverage by shift type
    rows.push('Coverage by Shift Type');
    rows.push('Shift Type,Total Positions,Filled Positions,Coverage Percentage');
    coverage.by_shift_type.forEach(type => {
      rows.push([
        type.shift_type,
        type.total_positions,
        type.filled_positions,
        type.coverage_percentage.toFixed(1)
      ].join(','));
    });
    
    rows.push(''); // Empty line
    
    // Hard to fill shifts
    rows.push('Hard to Fill Shifts');
    rows.push('Shift Type,Start Time,Filled Positions,Required Positions,Coverage Percentage');
    coverage.hard_to_fill.forEach(shift => {
      rows.push([
        shift.shift_type,
        new Date(shift.start_time).toLocaleString(),
        shift.filled_positions,
        shift.required_positions,
        shift.coverage_percentage.toFixed(1)
      ].join(','));
    });
    
    const csv = rows.join('\n');
    return new Blob([csv], { type: 'text/csv' });
  }

  static async exportPreferenceAnalytics(preferences: PreferenceAnalytics, format: 'csv' | 'json'): Promise<Blob> {
    if (format === 'json') {
      return new Blob([JSON.stringify(preferences, null, 2)], { type: 'application/json' });
    }

    // CSV format
    const rows: string[] = [];
    
    // Most preferred shifts
    rows.push('Most Preferred Shifts');
    rows.push('Shift Type,Start Time,Preferred Count,Neutral Count,Not Preferred Count,Not Available Count,Preference Score');
    preferences.most_preferred.forEach(shift => {
      rows.push([
        shift.shift_type,
        new Date(shift.start_time).toLocaleString(),
        shift.preferred_count,
        shift.neutral_count,
        shift.not_preferred_count,
        shift.not_available_count,
        shift.preference_score
      ].join(','));
    });
    
    rows.push(''); // Empty line
    
    // Conflict analysis
    rows.push('Preference Conflicts');
    rows.push('Shift Details,Preferred Count,Available Positions,Conflict Ratio');
    preferences.conflict_analysis.forEach(conflict => {
      rows.push([
        conflict.shift_details,
        conflict.preferred_count,
        conflict.available_positions,
        conflict.conflict_ratio.toFixed(2)
      ].join(','));
    });
    
    const csv = rows.join('\n');
    return new Blob([csv], { type: 'text/csv' });
  }
}