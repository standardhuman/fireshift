// Analytics service for computing metrics and generating reports

import { createClient } from '@/utils/supabase/server';
import { cookies } from 'next/headers';
import { 
  DashboardMetrics, 
  LeadAnalytics, 
  CoverageAnalytics, 
  PreferenceAnalytics,
  TimeBasedMetrics,
  ReportFilters 
} from '@/types/analytics';
import {
  LeadSatisfactionScore,
  ShiftCoverageStats,
  PreferenceStats,
  Shift,
  ShiftLead,
  Preference,
  ScheduleAssignment
} from '@/types/scheduling';
import { startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, format } from 'date-fns';
import { AnalyticsCache } from './analytics-cache';

export class AnalyticsService {
  private supabase;

  constructor() {
    // Constructor will be async-initialized in static methods
  }

  private async initialize() {
    const cookieStore = await cookies();
    this.supabase = createClient(cookieStore);
  }

  static async create() {
    const service = new AnalyticsService();
    await service.initialize();
    return service;
  }

  // Calculate satisfaction score for a lead
  private calculateSatisfactionScore(assignments: any[]): number {
    let score = 0;
    
    assignments.forEach(assignment => {
      const preference = assignment.preference?.preference_level;
      
      switch (preference) {
        case 'Preferred':
          score += 2;
          break;
        case 'Neutral':
          score += 1;
          break;
        case 'Not Preferred':
          score -= 1;
          break;
        // Not Available should never be assigned
      }
    });
    
    return score;
  }

  // Get dashboard metrics
  async getDashboardMetrics(filters?: ReportFilters): Promise<DashboardMetrics> {
    // Check cache first
    const cacheKey = AnalyticsCache.generateKey('dashboard-metrics', filters);
    const cached = AnalyticsCache.get<DashboardMetrics>(cacheKey);
    if (cached) return cached;

    try {
      // Get all leads
      const { data: leads, error: leadsError } = await this.supabase
        .from('shift_leads')
        .select('*');
      
      if (leadsError) throw leadsError;

      // Get all shifts with filters
      let shiftsQuery = this.supabase
        .from('shifts')
        .select('*');

      if (filters?.date_range) {
        shiftsQuery = shiftsQuery
          .gte('start_time', filters.date_range.start.toISOString())
          .lte('start_time', filters.date_range.end.toISOString());
      }

      if (filters?.shift_types && filters.shift_types.length > 0) {
        shiftsQuery = shiftsQuery.in('shift_type', filters.shift_types);
      }

      const { data: shifts, error: shiftsError } = await shiftsQuery;
      if (shiftsError) throw shiftsError;

      // Get all schedule assignments with preferences
      const { data: assignments, error: assignmentsError } = await this.supabase
        .from('schedule')
        .select(`
          *,
          shift:shifts(*),
          lead:shift_leads(*),
          preference:preferences(*)
        `);

      if (assignmentsError) throw assignmentsError;

      // Get all preferences
      const { data: preferences, error: prefsError } = await this.supabase
        .from('preferences')
        .select('*');

      if (prefsError) throw prefsError;

      // Calculate satisfaction metrics
      const leadScores = new Map<string, number>();
      const leadAssignments = new Map<string, any[]>();

      assignments?.forEach(assignment => {
        const leadId = assignment.user_id;
        if (!leadAssignments.has(leadId)) {
          leadAssignments.set(leadId, []);
        }
        leadAssignments.get(leadId)!.push(assignment);
      });

      let totalSatisfactionScore = 0;
      let satisfiedLeads = 0;
      let unsatisfiedLeads = 0;

      leadAssignments.forEach((assignments, leadId) => {
        const score = this.calculateSatisfactionScore(assignments);
        leadScores.set(leadId, score);
        totalSatisfactionScore += score;
        
        if (score > 0) satisfiedLeads++;
        else if (score < 0) unsatisfiedLeads++;
      });

      const averageSatisfaction = leadAssignments.size > 0 
        ? totalSatisfactionScore / leadAssignments.size 
        : 0;

      // Calculate coverage metrics
      const shiftCoverage = new Map<string, { filled: number, required: number }>();
      
      shifts?.forEach(shift => {
        shiftCoverage.set(shift.id, { 
          filled: 0, 
          required: shift.positions_available 
        });
      });

      assignments?.forEach(assignment => {
        const coverage = shiftCoverage.get(assignment.shift_id);
        if (coverage) {
          coverage.filled++;
        }
      });

      let fullyCovered = 0;
      let partiallyCovered = 0;
      let uncovered = 0;
      let totalPositions = 0;
      let filledPositions = 0;

      shiftCoverage.forEach((coverage) => {
        totalPositions += coverage.required;
        filledPositions += coverage.filled;
        
        if (coverage.filled === coverage.required) fullyCovered++;
        else if (coverage.filled > 0) partiallyCovered++;
        else uncovered++;
      });

      const coveragePercentage = totalPositions > 0 
        ? (filledPositions / totalPositions) * 100 
        : 0;

      // Calculate participation metrics
      const activeLeads = new Set(preferences?.map(p => p.user_id) || []).size;
      const participationRate = leads && leads.length > 0 
        ? (activeLeads / leads.length) * 100 
        : 0;

      const averageShiftsPerLead = leadAssignments.size > 0
        ? Array.from(leadAssignments.values()).reduce((sum, assignments) => sum + assignments.length, 0) / leadAssignments.size
        : 0;

      // Calculate preference submission metrics
      const totalPossiblePreferences = (leads?.length || 0) * (shifts?.length || 0);
      const submittedPreferences = preferences?.length || 0;
      const submissionRate = totalPossiblePreferences > 0
        ? (submittedPreferences / totalPossiblePreferences) * 100
        : 0;

      const result: DashboardMetrics = {
        overall_satisfaction: {
          average_score: averageSatisfaction,
          total_leads: leads?.length || 0,
          satisfied_leads: satisfiedLeads,
          unsatisfied_leads: unsatisfiedLeads
        },
        coverage_overview: {
          total_shifts: shifts?.length || 0,
          fully_covered: fullyCovered,
          partially_covered: partiallyCovered,
          uncovered: uncovered,
          coverage_percentage: coveragePercentage
        },
        participation: {
          total_leads: leads?.length || 0,
          active_leads: activeLeads,
          participation_rate: participationRate,
          average_shifts_per_lead: averageShiftsPerLead
        },
        preference_submission: {
          total_possible: totalPossiblePreferences,
          submitted: submittedPreferences,
          submission_rate: submissionRate,
          last_submission_date: preferences && preferences.length > 0
            ? preferences.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())[0].created_at
            : undefined
        }
      };

      // Cache the result
      AnalyticsCache.set(cacheKey, result);
      
      return result;
    } catch (error) {
      console.error('Error calculating dashboard metrics:', error);
      throw error;
    }
  }

  // Get lead satisfaction scores
  async getLeadSatisfactionScores(filters?: ReportFilters): Promise<LeadSatisfactionScore[]> {
    // Check cache first
    const cacheKey = AnalyticsCache.generateKey('lead-scores', filters);
    const cached = AnalyticsCache.get<LeadSatisfactionScore[]>(cacheKey);
    if (cached) return cached;

    try {
      // Get all schedule assignments with related data
      let query = this.supabase
        .from('schedule')
        .select(`
          *,
          shift:shifts(*),
          lead:shift_leads(*),
          preference:preferences!inner(*)
        `);

      const { data: assignments, error } = await query;
      if (error) throw error;

      // Group assignments by lead
      const leadAssignmentsMap = new Map<string, any[]>();
      
      assignments?.forEach(assignment => {
        const leadId = assignment.user_id;
        if (!leadAssignmentsMap.has(leadId)) {
          leadAssignmentsMap.set(leadId, []);
        }
        leadAssignmentsMap.get(leadId)!.push(assignment);
      });

      // Calculate scores for each lead
      const scores: LeadSatisfactionScore[] = [];
      
      leadAssignmentsMap.forEach((assignments, leadId) => {
        const lead = assignments[0]?.lead;
        if (!lead) return;

        let preferredCount = 0;
        let neutralCount = 0;
        let notPreferredCount = 0;
        
        assignments.forEach(assignment => {
          const preference = assignment.preference?.preference_level;
          
          switch (preference) {
            case 'Preferred':
              preferredCount++;
              break;
            case 'Neutral':
              neutralCount++;
              break;
            case 'Not Preferred':
              notPreferredCount++;
              break;
          }
        });

        const satisfactionScore = (preferredCount * 2) + (neutralCount * 1) + (notPreferredCount * -1);
        const maxPossibleScore = assignments.length * 2;
        const satisfactionPercentage = maxPossibleScore > 0 
          ? ((satisfactionScore + assignments.length) / (maxPossibleScore + assignments.length)) * 100 
          : 0;

        scores.push({
          lead_id: leadId,
          lead_name: lead.name,
          total_shifts: assignments.length,
          preferred_assigned: preferredCount,
          neutral_assigned: neutralCount,
          not_preferred_assigned: notPreferredCount,
          satisfaction_score: satisfactionScore,
          satisfaction_percentage: satisfactionPercentage
        });
      });

      // Sort by satisfaction score descending
      scores.sort((a, b) => b.satisfaction_score - a.satisfaction_score);

      // Cache the result
      AnalyticsCache.set(cacheKey, scores);

      return scores;
    } catch (error) {
      console.error('Error calculating lead satisfaction scores:', error);
      throw error;
    }
  }

  // Get shift coverage statistics
  async getShiftCoverageStats(filters?: ReportFilters): Promise<ShiftCoverageStats[]> {
    try {
      // Get shifts with assignments
      let shiftsQuery = this.supabase
        .from('shifts')
        .select(`
          *,
          assignments:schedule(*)
        `);

      if (filters?.date_range) {
        shiftsQuery = shiftsQuery
          .gte('start_time', filters.date_range.start.toISOString())
          .lte('start_time', filters.date_range.end.toISOString());
      }

      if (filters?.shift_types && filters.shift_types.length > 0) {
        shiftsQuery = shiftsQuery.in('shift_type', filters.shift_types);
      }

      const { data: shifts, error } = await shiftsQuery;
      if (error) throw error;

      const stats: ShiftCoverageStats[] = shifts?.map(shift => {
        const filledPositions = shift.assignments?.length || 0;
        const coveragePercentage = shift.positions_available > 0 
          ? (filledPositions / shift.positions_available) * 100 
          : 0;

        return {
          shift_id: shift.id,
          shift_type: shift.shift_type,
          start_time: shift.start_time,
          filled_positions: filledPositions,
          required_positions: shift.positions_available,
          coverage_percentage: coveragePercentage,
          is_fully_covered: filledPositions >= shift.positions_available
        };
      }) || [];

      return stats;
    } catch (error) {
      console.error('Error calculating shift coverage stats:', error);
      throw error;
    }
  }

  // Get preference statistics
  async getPreferenceStats(filters?: ReportFilters): Promise<PreferenceStats[]> {
    try {
      // Get shifts with preferences
      let shiftsQuery = this.supabase
        .from('shifts')
        .select(`
          *,
          preferences:preferences(*)
        `);

      if (filters?.date_range) {
        shiftsQuery = shiftsQuery
          .gte('start_time', filters.date_range.start.toISOString())
          .lte('start_time', filters.date_range.end.toISOString());
      }

      const { data: shifts, error } = await shiftsQuery;
      if (error) throw error;

      const stats: PreferenceStats[] = shifts?.map(shift => {
        const preferences = shift.preferences || [];
        
        let preferredCount = 0;
        let neutralCount = 0;
        let notPreferredCount = 0;
        let notAvailableCount = 0;

        preferences.forEach(pref => {
          switch (pref.preference_level) {
            case 'Preferred':
              preferredCount++;
              break;
            case 'Neutral':
              neutralCount++;
              break;
            case 'Not Preferred':
              notPreferredCount++;
              break;
            case 'Not Available':
              notAvailableCount++;
              break;
          }
        });

        // Calculate preference score (higher = more desirable)
        const preferenceScore = (preferredCount * 3) + (neutralCount * 1) + (notPreferredCount * -1) + (notAvailableCount * -2);

        return {
          shift_id: shift.id,
          shift_type: shift.shift_type,
          start_time: shift.start_time,
          preferred_count: preferredCount,
          neutral_count: neutralCount,
          not_preferred_count: notPreferredCount,
          not_available_count: notAvailableCount,
          preference_score: preferenceScore
        };
      }) || [];

      return stats;
    } catch (error) {
      console.error('Error calculating preference stats:', error);
      throw error;
    }
  }

  // Get time-based metrics
  async getTimeBasedMetrics(
    period: 'daily' | 'weekly' | 'monthly',
    filters?: ReportFilters
  ): Promise<TimeBasedMetrics> {
    try {
      const metrics = await this.getDashboardMetrics(filters);
      
      // For now, return current snapshot
      // In a real implementation, this would aggregate historical data
      const now = new Date();
      let startDate: Date;
      let endDate: Date;

      switch (period) {
        case 'daily':
          startDate = startOfDay(now);
          endDate = endOfDay(now);
          break;
        case 'weekly':
          startDate = startOfWeek(now);
          endDate = endOfWeek(now);
          break;
        case 'monthly':
          startDate = startOfMonth(now);
          endDate = endOfMonth(now);
          break;
      }

      return {
        period,
        start_date: startDate.toISOString(),
        end_date: endDate.toISOString(),
        data_points: [{
          date: format(now, 'yyyy-MM-dd'),
          satisfaction_score: metrics.overall_satisfaction.average_score,
          coverage_percentage: metrics.coverage_overview.coverage_percentage,
          shifts_count: metrics.coverage_overview.total_shifts
        }]
      };
    } catch (error) {
      console.error('Error calculating time-based metrics:', error);
      throw error;
    }
  }

  // Get individual lead analytics
  async getLeadAnalytics(leadId: string): Promise<LeadAnalytics | null> {
    try {
      const scores = await this.getLeadSatisfactionScores();
      const leadScore = scores.find(s => s.lead_id === leadId);
      
      if (!leadScore) return null;

      // Get lead's assignments with shift details
      const { data: assignments, error } = await this.supabase
        .from('schedule')
        .select(`
          *,
          shift:shifts(*),
          preference:preferences!inner(*)
        `)
        .eq('user_id', leadId);

      if (error) throw error;

      const shiftHistory = assignments?.map(assignment => ({
        shift_id: assignment.shift_id,
        shift_type: assignment.shift?.shift_type || '',
        start_time: assignment.shift?.start_time || '',
        preference_level: assignment.preference?.preference_level || '',
        satisfaction_impact: assignment.preference?.preference_level === 'Preferred' ? 2 :
                           assignment.preference?.preference_level === 'Neutral' ? 1 :
                           assignment.preference?.preference_level === 'Not Preferred' ? -1 : 0
      })) || [];

      // Calculate rank and percentile
      const rank = scores.findIndex(s => s.lead_id === leadId) + 1;
      const percentile = ((scores.length - rank) / scores.length) * 100;

      return {
        lead: leadScore,
        shift_history: shiftHistory,
        comparative_rank: rank,
        percentile: percentile
      };
    } catch (error) {
      console.error('Error getting lead analytics:', error);
      throw error;
    }
  }

  // Get coverage analytics
  async getCoverageAnalytics(filters?: ReportFilters): Promise<CoverageAnalytics> {
    try {
      const coverageStats = await this.getShiftCoverageStats(filters);
      
      // Group by shift type
      const byShiftType = new Map<string, { total: number, filled: number }>();
      
      coverageStats.forEach(stat => {
        if (!byShiftType.has(stat.shift_type)) {
          byShiftType.set(stat.shift_type, { total: 0, filled: 0 });
        }
        const type = byShiftType.get(stat.shift_type)!;
        type.total += stat.required_positions;
        type.filled += stat.filled_positions;
      });

      const byShiftTypeArray = Array.from(byShiftType.entries()).map(([type, data]) => ({
        shift_type: type,
        total_positions: data.total,
        filled_positions: data.filled,
        coverage_percentage: data.total > 0 ? (data.filled / data.total) * 100 : 0
      }));

      // Group by time of day
      const byTimeOfDay = new Map<number, { coverage: number, count: number }>();
      
      coverageStats.forEach(stat => {
        const hour = new Date(stat.start_time).getHours();
        if (!byTimeOfDay.has(hour)) {
          byTimeOfDay.set(hour, { coverage: 0, count: 0 });
        }
        const time = byTimeOfDay.get(hour)!;
        time.coverage += stat.coverage_percentage;
        time.count++;
      });

      const byTimeOfDayArray = Array.from(byTimeOfDay.entries()).map(([hour, data]) => ({
        hour,
        average_coverage: data.count > 0 ? data.coverage / data.count : 0,
        shift_count: data.count
      })).sort((a, b) => a.hour - b.hour);

      // Find hard to fill shifts
      const hardToFill = coverageStats
        .filter(stat => stat.coverage_percentage < 100)
        .sort((a, b) => a.coverage_percentage - b.coverage_percentage)
        .slice(0, 10);

      // Get preference stats for over-requested analysis
      const preferenceStats = await this.getPreferenceStats(filters);
      const overRequested = preferenceStats
        .sort((a, b) => b.preference_score - a.preference_score)
        .slice(0, 10);

      return {
        by_shift_type: byShiftTypeArray,
        by_time_of_day: byTimeOfDayArray,
        hard_to_fill: hardToFill,
        over_requested: overRequested
      };
    } catch (error) {
      console.error('Error calculating coverage analytics:', error);
      throw error;
    }
  }

  // Get preference analytics
  async getPreferenceAnalytics(filters?: ReportFilters): Promise<PreferenceAnalytics> {
    try {
      const preferenceStats = await this.getPreferenceStats(filters);
      
      // Sort for most and least preferred
      const sortedByScore = [...preferenceStats].sort((a, b) => b.preference_score - a.preference_score);
      const mostPreferred = sortedByScore.slice(0, 10);
      const leastPreferred = sortedByScore.slice(-10).reverse();

      // Get shifts with assignments for conflict analysis
      const { data: shifts, error: shiftsError } = await this.supabase
        .from('shifts')
        .select(`
          *,
          preferences:preferences(*)
        `);

      if (shiftsError) throw shiftsError;

      const conflictAnalysis = shifts?.map(shift => {
        const preferredCount = shift.preferences?.filter(p => p.preference_level === 'Preferred').length || 0;
        const conflictRatio = shift.positions_available > 0 ? preferredCount / shift.positions_available : 0;
        
        return {
          shift_id: shift.id,
          shift_details: `${shift.shift_type} - ${new Date(shift.start_time).toLocaleDateString()}`,
          preferred_count: preferredCount,
          available_positions: shift.positions_available,
          conflict_ratio: conflictRatio
        };
      })
      .filter(analysis => analysis.conflict_ratio > 1)
      .sort((a, b) => b.conflict_ratio - a.conflict_ratio)
      .slice(0, 10) || [];

      // Get submission patterns
      const { data: preferences, error: prefsError } = await this.supabase
        .from('preferences')
        .select(`
          *,
          lead:shift_leads(*)
        `);

      if (prefsError) throw prefsError;

      // Group preferences by lead
      const leadPreferences = new Map<string, any[]>();
      
      preferences?.forEach(pref => {
        if (!leadPreferences.has(pref.user_id)) {
          leadPreferences.set(pref.user_id, []);
        }
        leadPreferences.get(pref.user_id)!.push(pref);
      });

      const submissionPatterns = Array.from(leadPreferences.entries()).map(([leadId, prefs]) => {
        const lead = prefs[0]?.lead;
        const distribution = {
          preferred: prefs.filter(p => p.preference_level === 'Preferred').length,
          neutral: prefs.filter(p => p.preference_level === 'Neutral').length,
          not_preferred: prefs.filter(p => p.preference_level === 'Not Preferred').length,
          not_available: prefs.filter(p => p.preference_level === 'Not Available').length
        };

        // Find latest submission time
        const latestSubmission = prefs.reduce((latest, pref) => {
          const prefTime = new Date(pref.created_at).getTime();
          return prefTime > latest ? prefTime : latest;
        }, 0);

        return {
          lead_id: leadId,
          lead_name: lead?.name || 'Unknown',
          submission_time: latestSubmission > 0 ? new Date(latestSubmission).toISOString() : undefined,
          days_before_deadline: undefined, // Would need deadline info
          preference_distribution: distribution
        };
      });

      return {
        most_preferred: mostPreferred,
        least_preferred: leastPreferred,
        conflict_analysis: conflictAnalysis,
        submission_patterns: submissionPatterns
      };
    } catch (error) {
      console.error('Error calculating preference analytics:', error);
      throw error;
    }
  }
}