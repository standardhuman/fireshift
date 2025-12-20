'use client';

import React, { useState, useEffect } from 'react';
import { ChevronLeftIcon, ChevronRightIcon, PrinterIcon, DownloadIcon, SparklesIcon } from '@heroicons/react/24/outline';
import { ScheduleDisplayAssignment, ScheduleFilters } from '@/types/schedule-display';
import { ScheduleDisplayService } from '@/lib/schedule-display-service';
import { 
  generateMonthCalendar, 
  formatShortDate, 
  formatTime, 
  getShiftColor,
  filterAssignments 
} from '@/lib/schedule-utils';

interface CalendarViewProps {
  initialFilters?: ScheduleFilters;
}

type ViewType = 'monthly' | 'weekly' | 'daily';

export default function CalendarView({ initialFilters }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewType, setViewType] = useState<ViewType>('monthly');
  const [assignments, setAssignments] = useState<ScheduleDisplayAssignment[]>([]);
  const [filteredAssignments, setFilteredAssignments] = useState<ScheduleDisplayAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters] = useState<ScheduleFilters>(initialFilters || {});

  const scheduleService = new ScheduleDisplayService();

  useEffect(() => {
    loadScheduleData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentDate, viewType]);

  useEffect(() => {
    // Apply filters when assignments or filters change
    const filtered = filterAssignments(assignments, filters);
    setFilteredAssignments(filtered);
  }, [assignments, filters]);

  const loadScheduleData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Calculate date range based on view type
      let dateRange;
      if (viewType === 'daily') {
        const start = new Date(currentDate);
        start.setHours(0, 0, 0, 0);
        const end = new Date(currentDate);
        end.setHours(23, 59, 59, 999);
        dateRange = { start, end };
      } else if (viewType === 'weekly') {
        const start = new Date(currentDate);
        start.setDate(start.getDate() - start.getDay());
        start.setHours(0, 0, 0, 0);
        const end = new Date(start);
        end.setDate(end.getDate() + 6);
        end.setHours(23, 59, 59, 999);
        dateRange = { start, end };
      } else {
        // Monthly
        const start = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
        const end = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
        end.setHours(23, 59, 59, 999);
        dateRange = { start, end };
      }

      const data = await scheduleService.getScheduleAssignments({ 
        ...filters, 
        dateRange 
      });
      setAssignments(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load schedule data');
    } finally {
      setLoading(false);
    }
  };

  const navigateDate = (direction: 'prev' | 'next') => {
    const newDate = new Date(currentDate);
    
    if (viewType === 'daily') {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 1 : -1));
    } else if (viewType === 'weekly') {
      newDate.setDate(newDate.getDate() + (direction === 'next' ? 7 : -7));
    } else {
      newDate.setMonth(newDate.getMonth() + (direction === 'next' ? 1 : -1));
    }
    
    setCurrentDate(newDate);
  };

  const getDateTitle = () => {
    if (viewType === 'daily') {
      return currentDate.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long', 
        day: 'numeric'
      });
    } else if (viewType === 'weekly') {
      const start = new Date(currentDate);
      start.setDate(start.getDate() - start.getDay());
      const end = new Date(start);
      end.setDate(end.getDate() + 6);
      return `${formatShortDate(start)} - ${formatShortDate(end)}, ${start.getFullYear()}`;
    } else {
      return currentDate.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long'
      });
    }
  };

  const renderMonthlyView = () => {
    const calendar = generateMonthCalendar(currentDate.getFullYear(), currentDate.getMonth());
    const dayAssignments = new Map<string, ScheduleDisplayAssignment[]>();
    
    // Group assignments by date
    filteredAssignments.forEach(assignment => {
      if (assignment.shift) {
        const dateKey = new Date(assignment.shift.start_time).toDateString();
        if (!dayAssignments.has(dateKey)) {
          dayAssignments.set(dateKey, []);
        }
        dayAssignments.get(dateKey)!.push(assignment);
      }
    });

    return (
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {/* Calendar Header */}
        <div className="grid grid-cols-7 gap-px bg-gray-200">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="bg-gray-50 py-2 px-3 text-center text-sm font-medium text-gray-700">
              {day}
            </div>
          ))}
        </div>

        {/* Calendar Grid */}
        <div className="grid grid-cols-7 gap-px bg-gray-200">
          {calendar.weeks.map((week, weekIndex) =>
            week.days.map((day, dayIndex) => {
              const dayKey = day.date.toDateString();
              const dayAssignmentList = dayAssignments.get(dayKey) || [];
              const isCurrentMonth = day.date.getMonth() === currentDate.getMonth();
              const isToday = day.date.toDateString() === new Date().toDateString();

              return (
                <div
                  key={`${weekIndex}-${dayIndex}`}
                  className={`bg-white min-h-[120px] p-2 ${
                    !isCurrentMonth ? 'text-gray-400' : ''
                  } ${isToday ? 'bg-blue-50' : ''}`}
                >
                  <div className={`text-sm font-medium mb-1 ${isToday ? 'text-blue-600' : ''}`}>
                    {day.date.getDate()}
                  </div>
                  
                  <div className="space-y-1">
                    {dayAssignmentList.slice(0, 3).map((assignment, index) => (
                      <div
                        key={assignment.id}
                        className="text-xs p-1 rounded truncate"
                        style={{ 
                          backgroundColor: assignment.shift ? `${getShiftColor(assignment.shift.shift_type)}20` : undefined,
                          borderLeft: `3px solid ${assignment.shift ? getShiftColor(assignment.shift.shift_type) : '#gray'}`
                        }}
                        title={`${assignment.shift?.shift_type} - ${assignment.lead?.name} (${assignment.position})${assignment.is_auto_generated ? ' - Auto-generated' : ''}`}
                      >
                        <div className="flex items-center justify-between">
                          <div className="font-medium">{assignment.shift?.shift_type}</div>
                          {assignment.is_auto_generated && (
                            <SparklesIcon className="h-3 w-3 text-purple-600" />
                          )}
                        </div>
                        <div className="text-gray-600">{assignment.lead?.name}</div>
                      </div>
                    ))}
                    
                    {dayAssignmentList.length > 3 && (
                      <div className="text-xs text-gray-500 font-medium">
                        +{dayAssignmentList.length - 3} more
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    );
  };

  const renderWeeklyView = () => {
    const weekStart = new Date(currentDate);
    weekStart.setDate(weekStart.getDate() - weekStart.getDay());
    
    const weekDays = Array.from({ length: 7 }, (_, i) => {
      const day = new Date(weekStart);
      day.setDate(day.getDate() + i);
      return day;
    });

    // Group assignments by date
    const dayAssignments = new Map<string, ScheduleDisplayAssignment[]>();
    filteredAssignments.forEach(assignment => {
      if (assignment.shift) {
        const dateKey = new Date(assignment.shift.start_time).toDateString();
        if (!dayAssignments.has(dateKey)) {
          dayAssignments.set(dateKey, []);
        }
        dayAssignments.get(dateKey)!.push(assignment);
      }
    });

    return (
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="grid grid-cols-7 gap-px bg-gray-200">
          {weekDays.map((day) => {
            const dayKey = day.toDateString();
            const dayAssignmentList = dayAssignments.get(dayKey) || [];
            const isToday = day.toDateString() === new Date().toDateString();

            return (
              <div key={dayKey} className="bg-white min-h-[400px] p-3">
                <div className={`text-center mb-3 ${isToday ? 'text-blue-600 font-bold' : ''}`}>
                  <div className="text-sm font-medium">
                    {day.toLocaleDateString('en-US', { weekday: 'short' })}
                  </div>
                  <div className={`text-lg ${isToday ? 'bg-blue-600 text-white rounded-full w-8 h-8 flex items-center justify-center mx-auto' : ''}`}>
                    {day.getDate()}
                  </div>
                </div>
                
                <div className="space-y-2">
                  {dayAssignmentList.map((assignment) => (
                    <div
                      key={assignment.id}
                      className="text-xs p-2 rounded border-l-4"
                      style={{ 
                        backgroundColor: assignment.shift ? `${getShiftColor(assignment.shift.shift_type)}10` : undefined,
                        borderLeftColor: assignment.shift ? getShiftColor(assignment.shift.shift_type) : 'gray'
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div className="font-medium text-gray-900">
                          {assignment.shift?.shift_type}
                        </div>
                        {assignment.is_auto_generated && (
                          <SparklesIcon className="h-3 w-3 text-purple-600" />
                        )}
                      </div>
                      <div className="text-gray-600">
                        {assignment.shift && formatTime(assignment.shift.start_time)} - {assignment.shift && formatTime(assignment.shift.end_time)}
                      </div>
                      <div className="text-gray-700 font-medium">
                        {assignment.lead?.name}
                      </div>
                      <div className="text-gray-500">
                        {assignment.position}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const renderDailyView = () => {
    const dayAssignments = filteredAssignments.filter(assignment => {
      if (!assignment.shift) return false;
      const assignmentDate = new Date(assignment.shift.start_time).toDateString();
      return assignmentDate === currentDate.toDateString();
    });

    // Group by shift time
    const shiftGroups = new Map<string, ScheduleDisplayAssignment[]>();
    dayAssignments.forEach(assignment => {
      if (assignment.shift) {
        const timeKey = `${assignment.shift.start_time}-${assignment.shift.end_time}`;
        if (!shiftGroups.has(timeKey)) {
          shiftGroups.set(timeKey, []);
        }
        shiftGroups.get(timeKey)!.push(assignment);
      }
    });

    const sortedShifts = Array.from(shiftGroups.entries()).sort((a, b) => {
      const timeA = new Date(a[1][0].shift!.start_time);
      const timeB = new Date(b[1][0].shift!.start_time);
      return timeA.getTime() - timeB.getTime();
    });

    return (
      <div className="bg-white rounded-lg shadow">
        {sortedShifts.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No shifts scheduled for this day.
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {sortedShifts.map(([timeKey, assignments]) => {
              const shift = assignments[0].shift!;
              return (
                <div key={timeKey} className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="text-lg font-medium text-gray-900">
                        {shift.shift_type}
                      </h3>
                      <p className="text-sm text-gray-600">
                        {formatTime(shift.start_time)} - {formatTime(shift.end_time)}
                      </p>
                    </div>
                    <div
                      className="w-4 h-4 rounded"
                      style={{ backgroundColor: getShiftColor(shift.shift_type) }}
                    />
                  </div>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {assignments.map((assignment) => (
                      <div
                        key={assignment.id}
                        className="border rounded-lg p-4 hover:shadow-md transition-shadow"
                      >
                        <div className="flex items-center justify-between">
                          <div className="font-medium text-gray-900">
                            {assignment.lead?.name}
                          </div>
                          {assignment.is_auto_generated && (
                            <SparklesIcon className="h-4 w-4 text-purple-600" title="Auto-generated" />
                          )}
                        </div>
                        <div className="text-sm text-gray-600">
                          {assignment.position}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <div className="text-red-600 mb-4">Error loading schedule: {error}</div>
        <button
          onClick={loadScheduleData}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center space-x-4">
          <button
            onClick={() => navigateDate('prev')}
            className="p-2 rounded-md border border-gray-300 hover:bg-gray-50"
          >
            <ChevronLeftIcon className="h-5 w-5" />
          </button>
          
          <h2 className="text-xl font-semibold text-gray-900 min-w-[300px] text-center">
            {getDateTitle()}
          </h2>
          
          <button
            onClick={() => navigateDate('next')}
            className="p-2 rounded-md border border-gray-300 hover:bg-gray-50"
          >
            <ChevronRightIcon className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center space-x-2">
          {/* View Type Selector */}
          <div className="flex rounded-md shadow-sm">
            {[
              { key: 'daily', label: 'Day' },
              { key: 'weekly', label: 'Week' },
              { key: 'monthly', label: 'Month' }
            ].map((view) => (
              <button
                key={view.key}
                onClick={() => setViewType(view.key as ViewType)}
                className={`px-4 py-2 text-sm font-medium border ${
                  viewType === view.key
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-white text-gray-700 border-gray-300 hover:bg-gray-50'
                } ${view.key === 'daily' ? 'rounded-l-md' : ''} ${
                  view.key === 'monthly' ? 'rounded-r-md' : ''
                } ${view.key === 'weekly' ? '-ml-px' : ''}`}
              >
                {view.label}
              </button>
            ))}
          </div>

          {/* Action Buttons */}
          <button
            onClick={() => window.print()}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <PrinterIcon className="h-4 w-4" />
          </button>
          
          <button
            className="px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <DownloadIcon className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Calendar Content */}
      <div>
        {viewType === 'monthly' && renderMonthlyView()}
        {viewType === 'weekly' && renderWeeklyView()}
        {viewType === 'daily' && renderDailyView()}
      </div>

      {/* Summary Statistics */}
      <div className="bg-gray-50 rounded-lg p-4">
        <h3 className="text-sm font-medium text-gray-900 mb-2">Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          <div className="text-center">
            <div className="text-2xl font-bold text-blue-600">
              {filteredAssignments.length}
            </div>
            <div className="text-sm text-gray-600">Total Assignments</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-green-600">
              {new Set(filteredAssignments.map(a => a.user_id)).size}
            </div>
            <div className="text-sm text-gray-600">Shift Leads</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-purple-600">
              {new Set(filteredAssignments.map(a => a.shift_id)).size}
            </div>
            <div className="text-sm text-gray-600">Unique Shifts</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-orange-600">
              {new Set(filteredAssignments.map(a => a.shift?.shift_type)).size}
            </div>
            <div className="text-sm text-gray-600">Shift Types</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-indigo-600 flex items-center justify-center">
              <SparklesIcon className="h-6 w-6 mr-1" />
              {filteredAssignments.filter(a => a.is_auto_generated).length}
            </div>
            <div className="text-sm text-gray-600">Auto-generated</div>
          </div>
        </div>
      </div>
    </div>
  );
}