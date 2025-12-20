'use client';

import React, { useState, useEffect } from 'react';
import { 
  CalendarIcon, 
  ClockIcon,
  DocumentArrowDownIcon,
  ChartBarIcon,
  ExclamationTriangleIcon
} from '@heroicons/react/24/outline';
import { ScheduleDisplayAssignment } from '@/types/schedule-display';
import { ScheduleDisplayService } from '@/lib/schedule-display-service';
import { 
  formatDate, 
  formatTime, 
  getShiftColor,
  groupAssignmentsByDate 
} from '@/lib/schedule-utils';

export default function PersonalView() {
  const [assignments, setAssignments] = useState<ScheduleDisplayAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [stats, setStats] = useState<{
    totalShifts: number;
    totalHours: number;
    upcomingShifts: number;
    completedShifts: number;
    shiftTypeBreakdown: Record<string, number>;
    satisfactionScore?: number;
  } | null>(null);

  const scheduleService = new ScheduleDisplayService();

  useEffect(() => {
    loadPersonalSchedule();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const loadPersonalSchedule = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await scheduleService.getCurrentUserAssignments();
      setAssignments(data);
      
      // Calculate statistics
      calculateStats(data);
      
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load personal schedule');
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (assignments: ScheduleDisplayAssignment[]) => {
    const now = new Date();
    let totalHours = 0;
    let upcomingShifts = 0;
    let completedShifts = 0;
    const shiftTypeBreakdown: Record<string, number> = {};

    assignments.forEach(assignment => {
      if (assignment.shift) {
        const shiftStart = new Date(assignment.shift.start_time);
        const shiftEnd = new Date(assignment.shift.end_time);
        
        // Calculate hours
        const hours = (shiftEnd.getTime() - shiftStart.getTime()) / (1000 * 60 * 60);
        totalHours += hours;
        
        // Count upcoming vs completed
        if (shiftStart > now) {
          upcomingShifts++;
        } else {
          completedShifts++;
        }
        
        // Shift type breakdown
        const shiftType = assignment.shift.shift_type;
        shiftTypeBreakdown[shiftType] = (shiftTypeBreakdown[shiftType] || 0) + 1;
      }
    });

    setStats({
      totalShifts: assignments.length,
      totalHours: Math.round(totalHours * 100) / 100,
      upcomingShifts,
      completedShifts,
      shiftTypeBreakdown
    });
  };

  const exportToCalendar = () => {
    // Generate iCal format
    let icalContent = 'BEGIN:VCALENDAR\nVERSION:2.0\nPRODID:FireShift\n';
    
    assignments.forEach(assignment => {
      if (assignment.shift) {
        const startDate = new Date(assignment.shift.start_time);
        const endDate = new Date(assignment.shift.end_time);
        
        // Format dates for iCal (YYYYMMDDTHHMMSSZ)
        const formatICalDate = (date: Date) => {
          return date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
        };
        
        icalContent += 'BEGIN:VEVENT\n';
        icalContent += `UID:${assignment.id}@fireshift.com\n`;
        icalContent += `DTSTART:${formatICalDate(startDate)}\n`;
        icalContent += `DTEND:${formatICalDate(endDate)}\n`;
        icalContent += `SUMMARY:${assignment.shift.shift_type} Shift - ${assignment.position}\n`;
        icalContent += `DESCRIPTION:Shift Lead: ${assignment.lead?.name || 'Unknown'}\n`;
        icalContent += 'END:VEVENT\n';
      }
    });
    
    icalContent += 'END:VCALENDAR';
    
    // Download file
    const blob = new Blob([icalContent], { type: 'text/calendar' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'my-schedule.ics';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getNextShift = () => {
    const now = new Date();
    const upcomingAssignments = assignments
      .filter(a => a.shift && new Date(a.shift.start_time) > now)
      .sort((a, b) => {
        if (!a.shift || !b.shift) return 0;
        return new Date(a.shift.start_time).getTime() - new Date(b.shift.start_time).getTime();
      });
    
    return upcomingAssignments[0] || null;
  };

  const renderStatCard = (title: string, value: string | number, subtitle?: string, icon?: React.ReactNode) => (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center">
        {icon && <div className="mr-4 text-gray-400">{icon}</div>}
        <div className="flex-1">
          <div className="text-2xl font-bold text-gray-900">{value}</div>
          <div className="text-sm font-medium text-gray-600">{title}</div>
          {subtitle && <div className="text-xs text-gray-500">{subtitle}</div>}
        </div>
      </div>
    </div>
  );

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
        <ExclamationTriangleIcon className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <div className="text-red-600 mb-4">Error loading personal schedule: {error}</div>
        <button
          onClick={loadPersonalSchedule}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const nextShift = getNextShift();
  const groupedAssignments = groupAssignmentsByDate(assignments);
  const sortedDates = Array.from(groupedAssignments.keys()).sort();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">My Schedule</h2>
          <p className="text-gray-600">
            Your personal shift assignments and schedule overview.
          </p>
        </div>
        
        <div className="flex space-x-2">
          <button
            onClick={exportToCalendar}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <CalendarIcon className="h-4 w-4 mr-2" />
            Export to Calendar
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <DocumentArrowDownIcon className="h-4 w-4 mr-2" />
            Print Schedule
          </button>
        </div>
      </div>

      {/* Next Shift Alert */}
      {nextShift && (
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start">
            <ClockIcon className="h-5 w-5 text-blue-600 mt-0.5 mr-3" />
            <div className="flex-1">
              <h3 className="text-sm font-medium text-blue-800">Next Shift</h3>
              <div className="mt-1 text-sm text-blue-700">
                <strong>{nextShift.shift?.shift_type}</strong> on{' '}
                {nextShift.shift && formatDate(new Date(nextShift.shift.start_time))} from{' '}
                {nextShift.shift && formatTime(nextShift.shift.start_time)} to{' '}
                {nextShift.shift && formatTime(nextShift.shift.end_time)}
              </div>
              <div className="text-xs text-blue-600 mt-1">
                Position: {nextShift.position}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Statistics Grid */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {renderStatCard(
            'Total Shifts',
            stats.totalShifts,
            undefined,
            <ChartBarIcon className="h-6 w-6" />
          )}
          {renderStatCard(
            'Total Hours',
            stats.totalHours,
            undefined,
            <ClockIcon className="h-6 w-6" />
          )}
          {renderStatCard(
            'Upcoming',
            stats.upcomingShifts,
            'shifts remaining',
            <CalendarIcon className="h-6 w-6" />
          )}
          {renderStatCard(
            'Completed',
            stats.completedShifts,
            'shifts finished'
          )}
        </div>
      )}

      {/* Shift Type Breakdown */}
      {stats && Object.keys(stats.shiftTypeBreakdown).length > 0 && (
        <div className="bg-white rounded-lg shadow">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Shift Type Breakdown</h3>
          </div>
          <div className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {Object.entries(stats.shiftTypeBreakdown).map(([shiftType, count]) => (
                <div key={shiftType} className="flex items-center">
                  <div 
                    className="w-4 h-4 rounded mr-3"
                    style={{ backgroundColor: getShiftColor(shiftType) }}
                  />
                  <div className="flex-1">
                    <div className="text-sm font-medium text-gray-900">{shiftType}</div>
                    <div className="text-sm text-gray-500">{count} shifts</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Schedule Timeline */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Schedule Timeline</h3>
        </div>
        
        {assignments.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            You don't have any scheduled shifts yet.
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {sortedDates.map(dateKey => {
              const dayAssignments = groupedAssignments.get(dateKey) || [];
              const date = new Date(dateKey);
              const isToday = date.toDateString() === new Date().toDateString();
              const isPast = date < new Date() && !isToday;
              
              return (
                <div key={dateKey} className={`p-6 ${isPast ? 'opacity-60' : ''}`}>
                  <div className="flex items-center justify-between mb-4">
                    <h4 className={`text-lg font-medium ${isToday ? 'text-blue-600' : 'text-gray-900'}`}>
                      {formatDate(date)}
                      {isToday && <span className="ml-2 text-sm font-normal text-blue-500">(Today)</span>}
                    </h4>
                    <div className="text-sm text-gray-500">
                      {dayAssignments.length} shift{dayAssignments.length !== 1 ? 's' : ''}
                    </div>
                  </div>
                  
                  <div className="space-y-3">
                    {dayAssignments
                      .sort((a, b) => {
                        if (!a.shift || !b.shift) return 0;
                        return new Date(a.shift.start_time).getTime() - new Date(b.shift.start_time).getTime();
                      })
                      .map(assignment => (
                        <div
                          key={assignment.id}
                          className="flex items-center p-4 border border-gray-200 rounded-lg hover:shadow-md transition-shadow"
                        >
                          <div 
                            className="w-1 h-16 rounded-full mr-4"
                            style={{ backgroundColor: assignment.shift ? getShiftColor(assignment.shift.shift_type) : 'gray' }}
                          />
                          
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <h5 className="text-lg font-medium text-gray-900">
                                {assignment.shift?.shift_type}
                              </h5>
                              <div className="text-sm text-gray-500">
                                {assignment.shift && (
                                  <>
                                    {formatTime(assignment.shift.start_time)} - {formatTime(assignment.shift.end_time)}
                                  </>
                                )}
                              </div>
                            </div>
                            
                            <div className="mt-1 text-sm text-gray-600">
                              Position: <span className="font-medium">{assignment.position}</span>
                            </div>
                            
                            {assignment.shift && (
                              <div className="mt-1 text-xs text-gray-500">
                                Duration: {Math.round(
                                  (new Date(assignment.shift.end_time).getTime() - 
                                   new Date(assignment.shift.start_time).getTime()) / 
                                  (1000 * 60 * 60)
                                )} hours
                              </div>
                            )}
                          </div>
                        </div>
                      ))
                    }
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}