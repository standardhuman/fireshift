import { 
  ScheduleDisplayAssignment, 
  ScheduleDay, 
  ScheduleWeek, 
  ScheduleMonth,
  ScheduleFilters,
  ShiftCoverage,
  CoverageStatus,
  SHIFT_COLORS,
  POSITION_COLORS
} from '@/types/schedule-display';
import { Shift, ScheduleAssignment } from '@/types/scheduling';

/**
 * Get color for a shift type
 */
export function getShiftColor(shiftType: string): string {
  return SHIFT_COLORS[shiftType] || SHIFT_COLORS.default;
}

/**
 * Get color for a position
 */
export function getPositionColor(position: string): string {
  return POSITION_COLORS[position] || POSITION_COLORS.default;
}

/**
 * Format time for display
 */
export function formatTime(timeString: string): string {
  const date = new Date(timeString);
  return date.toLocaleTimeString('en-US', { 
    hour: 'numeric', 
    minute: '2-digit',
    hour12: true 
  });
}

/**
 * Format date for display
 */
export function formatDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

/**
 * Format short date for display
 */
export function formatShortDate(date: Date): string {
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric'
  });
}

/**
 * Get date range for a given period
 */
export function getDateRange(period: 'week' | 'month', referenceDate: Date = new Date()): { start: Date; end: Date } {
  const start = new Date(referenceDate);
  const end = new Date(referenceDate);

  if (period === 'week') {
    // Start of week (Sunday)
    start.setDate(start.getDate() - start.getDay());
    start.setHours(0, 0, 0, 0);
    
    // End of week (Saturday)
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);
  } else if (period === 'month') {
    // Start of month
    start.setDate(1);
    start.setHours(0, 0, 0, 0);
    
    // End of month
    end.setMonth(end.getMonth() + 1, 0);
    end.setHours(23, 59, 59, 999);
  }

  return { start, end };
}

/**
 * Group assignments by date
 */
export function groupAssignmentsByDate(assignments: ScheduleDisplayAssignment[]): Map<string, ScheduleDisplayAssignment[]> {
  const grouped = new Map<string, ScheduleDisplayAssignment[]>();
  
  assignments.forEach(assignment => {
    if (assignment.shift) {
      const date = new Date(assignment.shift.start_time).toDateString();
      if (!grouped.has(date)) {
        grouped.set(date, []);
      }
      grouped.get(date)!.push(assignment);
    }
  });

  return grouped;
}

/**
 * Filter assignments based on criteria
 */
export function filterAssignments(
  assignments: ScheduleDisplayAssignment[], 
  filters: ScheduleFilters
): ScheduleDisplayAssignment[] {
  return assignments.filter(assignment => {
    // Date range filter
    if (filters.dateRange && assignment.shift) {
      const shiftDate = new Date(assignment.shift.start_time);
      if (shiftDate < filters.dateRange.start || shiftDate > filters.dateRange.end) {
        return false;
      }
    }

    // Shift type filter
    if (filters.shiftTypes && filters.shiftTypes.length > 0 && assignment.shift) {
      if (!filters.shiftTypes.includes(assignment.shift.shift_type)) {
        return false;
      }
    }

    // Lead filter
    if (filters.leads && filters.leads.length > 0) {
      if (!filters.leads.includes(assignment.user_id)) {
        return false;
      }
    }

    // Position filter
    if (filters.positions && filters.positions.length > 0 && assignment.position) {
      if (!filters.positions.includes(assignment.position)) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Calculate shift coverage status
 */
export function calculateShiftCoverage(
  shift: Shift, 
  assignments: ScheduleDisplayAssignment[]
): ShiftCoverage {
  const shiftAssignments = assignments.filter(a => a.shift_id === shift.id);
  const filledPositions = shiftAssignments.length;
  const requiredPositions = shift.positions_available;
  const coveragePercentage = requiredPositions > 0 ? (filledPositions / requiredPositions) * 100 : 0;

  let status: CoverageStatus;
  if (filledPositions === 0) {
    status = 'empty';
  } else if (filledPositions < requiredPositions) {
    status = 'partial';
  } else if (filledPositions === requiredPositions) {
    status = 'full';
  } else {
    status = 'overstaffed';
  }

  return {
    shift,
    assignments: shiftAssignments,
    status,
    filledPositions,
    requiredPositions,
    coveragePercentage
  };
}

/**
 * Get coverage status color
 */
export function getCoverageStatusColor(status: CoverageStatus): string {
  switch (status) {
    case 'full':
      return 'text-green-600 bg-green-100';
    case 'partial':
      return 'text-yellow-600 bg-yellow-100';
    case 'empty':
      return 'text-red-600 bg-red-100';
    case 'overstaffed':
      return 'text-blue-600 bg-blue-100';
    default:
      return 'text-gray-600 bg-gray-100';
  }
}

/**
 * Generate calendar grid for a month
 */
export function generateMonthCalendar(year: number, month: number): ScheduleMonth {
  const monthStart = new Date(year, month, 1);
  const monthEnd = new Date(year, month + 1, 0);
  
  // Start from the first Sunday of the calendar grid
  const calendarStart = new Date(monthStart);
  calendarStart.setDate(calendarStart.getDate() - calendarStart.getDay());
  
  // End at the last Saturday of the calendar grid
  const calendarEnd = new Date(monthEnd);
  calendarEnd.setDate(calendarEnd.getDate() + (6 - calendarEnd.getDay()));

  const weeks: ScheduleWeek[] = [];
  const currentDate = new Date(calendarStart);

  while (currentDate <= calendarEnd) {
    const weekStart = new Date(currentDate);
    const weekEnd = new Date(currentDate);
    weekEnd.setDate(weekEnd.getDate() + 6);

    const days: ScheduleDay[] = [];
    for (let i = 0; i < 7; i++) {
      const dayDate = new Date(currentDate);
      days.push({
        date: dayDate,
        assignments: [],
        shifts: []
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }

    weeks.push({
      weekStart,
      weekEnd,
      days
    });
  }

  return {
    monthStart,
    monthEnd,
    weeks
  };
}

/**
 * Sort assignments by various criteria
 */
export function sortAssignments(
  assignments: ScheduleDisplayAssignment[],
  sortBy: 'date' | 'shift_type' | 'lead_name' | 'position',
  sortOrder: 'asc' | 'desc' = 'asc'
): ScheduleDisplayAssignment[] {
  const sorted = [...assignments].sort((a, b) => {
    let comparison = 0;

    switch (sortBy) {
      case 'date':
        if (a.shift && b.shift) {
          comparison = new Date(a.shift.start_time).getTime() - new Date(b.shift.start_time).getTime();
        }
        break;
      case 'shift_type':
        if (a.shift && b.shift) {
          comparison = a.shift.shift_type.localeCompare(b.shift.shift_type);
        }
        break;
      case 'lead_name':
        if (a.lead && b.lead) {
          comparison = a.lead.name.localeCompare(b.lead.name);
        }
        break;
      case 'position':
        if (a.position && b.position) {
          comparison = a.position.localeCompare(b.position);
        }
        break;
    }

    return sortOrder === 'asc' ? comparison : -comparison;
  });

  return sorted;
}

/**
 * Get unique values from assignments for filter options
 */
export function getFilterOptions(assignments: ScheduleDisplayAssignment[]) {
  const shiftTypes = new Set<string>();
  const positions = new Set<string>();
  const leads = new Set<{ id: string; name: string }>();

  assignments.forEach(assignment => {
    if (assignment.shift) {
      shiftTypes.add(assignment.shift.shift_type);
    }
    if (assignment.position) {
      positions.add(assignment.position);
    }
    if (assignment.lead) {
      leads.add({ id: assignment.lead.id, name: assignment.lead.name });
    }
  });

  return {
    shiftTypes: Array.from(shiftTypes),
    positions: Array.from(positions),
    leads: Array.from(leads)
  };
}