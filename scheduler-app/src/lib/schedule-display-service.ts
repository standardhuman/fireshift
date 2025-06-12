import { createClient } from '@/utils/supabase/client';
import { ScheduleDisplayAssignment, ScheduleFilters } from '@/types/schedule-display';
import { SchedulingStatistics } from '@/types/scheduling';

export class ScheduleDisplayService {
  private supabase = createClient();

  /**
   * Fetch all schedule assignments with related data
   */
  async getScheduleAssignments(filters?: ScheduleFilters): Promise<ScheduleDisplayAssignment[]> {
    let query = this.supabase
      .from('schedule')
      .select(`
        id,
        shift_id,
        user_id,
        position,
        created_at,
        updated_at,
        shifts (
          id,
          start_time,
          end_time,
          shift_type,
          positions_available
        ),
        shift_leads (
          id,
          name,
          required_shifts
        )
      `)
      .order('shifts(start_time)', { ascending: true });

    // Apply filters if provided
    if (filters?.dateRange) {
      query = query
        .gte('shifts.start_time', filters.dateRange.start.toISOString())
        .lte('shifts.start_time', filters.dateRange.end.toISOString());
    }

    if (filters?.shiftTypes && filters.shiftTypes.length > 0) {
      query = query.in('shifts.shift_type', filters.shiftTypes);
    }

    if (filters?.leads && filters.leads.length > 0) {
      query = query.in('user_id', filters.leads);
    }

    if (filters?.positions && filters.positions.length > 0) {
      query = query.in('position', filters.positions);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching schedule assignments:', error);
      throw new Error('Failed to fetch schedule assignments');
    }

    // Transform the data to match our display format
    return (data || []).map(assignment => ({
      id: assignment.id,
      shift_id: assignment.shift_id,
      user_id: assignment.user_id,
      position: assignment.position,
      created_at: assignment.created_at,
      updated_at: assignment.updated_at,
      shift: assignment.shifts ? {
        id: assignment.shifts.id,
        start_time: assignment.shifts.start_time,
        end_time: assignment.shifts.end_time,
        shift_type: assignment.shifts.shift_type,
        positions_available: assignment.shifts.positions_available
      } : undefined,
      lead: assignment.shift_leads ? {
        id: assignment.shift_leads.id,
        name: assignment.shift_leads.name,
        required_shifts: assignment.shift_leads.required_shifts
      } : undefined
    }));
  }

  /**
   * Fetch assignments for a specific lead
   */
  async getLeadAssignments(leadId: string): Promise<ScheduleDisplayAssignment[]> {
    const { data, error } = await this.supabase
      .from('schedule')
      .select(`
        id,
        shift_id,
        user_id,
        position,
        created_at,
        updated_at,
        shifts (
          id,
          start_time,
          end_time,
          shift_type,
          positions_available
        ),
        shift_leads (
          id,
          name,
          required_shifts
        )
      `)
      .eq('user_id', leadId)
      .order('shifts(start_time)', { ascending: true });

    if (error) {
      console.error('Error fetching lead assignments:', error);
      throw new Error('Failed to fetch lead assignments');
    }

    return (data || []).map(assignment => ({
      id: assignment.id,
      shift_id: assignment.shift_id,
      user_id: assignment.user_id,
      position: assignment.position,
      created_at: assignment.created_at,
      updated_at: assignment.updated_at,
      shift: assignment.shifts ? {
        id: assignment.shifts.id,
        start_time: assignment.shifts.start_time,
        end_time: assignment.shifts.end_time,
        shift_type: assignment.shifts.shift_type,
        positions_available: assignment.shifts.positions_available
      } : undefined,
      lead: assignment.shift_leads ? {
        id: assignment.shift_leads.id,
        name: assignment.shift_leads.name,
        required_shifts: assignment.shift_leads.required_shifts
      } : undefined
    }));
  }

  /**
   * Fetch all shifts (including unassigned)
   */
  async getAllShifts() {
    const { data, error } = await this.supabase
      .from('shifts')
      .select('*')
      .order('start_time', { ascending: true });

    if (error) {
      console.error('Error fetching shifts:', error);
      throw new Error('Failed to fetch shifts');
    }

    return data || [];
  }

  /**
   * Fetch all shift leads
   */
  async getAllLeads() {
    const { data, error } = await this.supabase
      .from('shift_leads')
      .select('*')
      .order('name', { ascending: true });

    if (error) {
      console.error('Error fetching shift leads:', error);
      throw new Error('Failed to fetch shift leads');
    }

    return data || [];
  }

  /**
   * Fetch schedule statistics
   */
  async getScheduleStatistics(): Promise<SchedulingStatistics | null> {
    try {
      const response = await fetch('/api/schedule/stats');
      if (!response.ok) {
        throw new Error('Failed to fetch schedule statistics');
      }

      const data = await response.json();
      return data.statistics;
    } catch (error) {
      console.error('Error fetching schedule statistics:', error);
      return null;
    }
  }

  /**
   * Update schedule assignment
   */
  async updateAssignment(assignmentId: string, updates: Partial<ScheduleDisplayAssignment>) {
    const { data, error } = await this.supabase
      .from('schedule')
      .update({
        shift_id: updates.shift_id,
        user_id: updates.user_id,
        position: updates.position,
        updated_at: new Date().toISOString()
      })
      .eq('id', assignmentId)
      .select()
      .single();

    if (error) {
      console.error('Error updating assignment:', error);
      throw new Error('Failed to update assignment');
    }

    return data;
  }

  /**
   * Create new schedule assignment
   */
  async createAssignment(assignment: Omit<ScheduleDisplayAssignment, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await this.supabase
      .from('schedule')
      .insert({
        shift_id: assignment.shift_id,
        user_id: assignment.user_id,
        position: assignment.position,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating assignment:', error);
      throw new Error('Failed to create assignment');
    }

    return data;
  }

  /**
   * Delete schedule assignment
   */
  async deleteAssignment(assignmentId: string) {
    const { error } = await this.supabase
      .from('schedule')
      .delete()
      .eq('id', assignmentId);

    if (error) {
      console.error('Error deleting assignment:', error);
      throw new Error('Failed to delete assignment');
    }
  }

  /**
   * Get current user's assignments
   */
  async getCurrentUserAssignments(): Promise<ScheduleDisplayAssignment[]> {
    const { data: { user } } = await this.supabase.auth.getUser();
    
    if (!user) {
      throw new Error('User not authenticated');
    }

    // Check if user is a shift lead
    const { data: leadData } = await this.supabase
      .from('shift_leads')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!leadData) {
      return []; // User is not a shift lead
    }

    return this.getLeadAssignments(leadData.id);
  }
}