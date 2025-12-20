'use client';

import React, { useState, useEffect } from 'react';
import { 
  ExclamationTriangleIcon,
  CheckCircleIcon,
  XCircleIcon,
  InformationCircleIcon,
  ChevronDownIcon,
  ChevronRightIcon
} from '@heroicons/react/24/outline';
import { ScheduleDisplayAssignment, ShiftCoverage, CoverageStatus } from '@/types/schedule-display';
import { Shift } from '@/types/scheduling';
import { ScheduleDisplayService } from '@/lib/schedule-display-service';
import { 
  formatDate, 
  formatTime, 
  getShiftColor,
  calculateShiftCoverage,
  getCoverageStatusColor
} from '@/lib/schedule-utils';

interface CoverageStats {
  totalShifts: number;
  fullyStaffed: number;
  partiallyStaffed: number;
  unstaffed: number;
  overstaffed: number;
  totalPositions: number;
  filledPositions: number;
  overallCoverage: number;
}

export default function CoverageView() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [assignments, setAssignments] = useState<ScheduleDisplayAssignment[]>([]);
  const [coverage, setCoverage] = useState<ShiftCoverage[]>([]);
  const [stats, setStats] = useState<CoverageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedShifts, setExpandedShifts] = useState<Set<string>>(new Set());
  const [filterStatus, setFilterStatus] = useState<CoverageStatus | 'all'>('all');
  const [sortBy, setSortBy] = useState<'date' | 'coverage'>('date');

  const scheduleService = new ScheduleDisplayService();

  useEffect(() => {
    loadCoverageData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (shifts.length > 0 && assignments.length >= 0) {
      calculateCoverage();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shifts, assignments]);

  const loadCoverageData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Load both shifts and assignments
      const [shiftsData, assignmentsData] = await Promise.all([
        scheduleService.getAllShifts(),
        scheduleService.getScheduleAssignments()
      ]);
      
      setShifts(shiftsData);
      setAssignments(assignmentsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load coverage data');
    } finally {
      setLoading(false);
    }
  };

  const calculateCoverage = () => {
    const coverageData: ShiftCoverage[] = shifts.map(shift => 
      calculateShiftCoverage(shift, assignments)
    );

    // Sort coverage data
    const sorted = [...coverageData].sort((a, b) => {
      if (sortBy === 'date') {
        return new Date(a.shift.start_time).getTime() - new Date(b.shift.start_time).getTime();
      } else {
        return a.coveragePercentage - b.coveragePercentage;
      }
    });

    setCoverage(sorted);

    // Calculate statistics
    const totalPositions = shifts.reduce((sum, shift) => sum + shift.positions_available, 0);
    const filledPositions = assignments.length;
    
    const statusCounts = {
      full: 0,
      partial: 0,
      empty: 0,
      overstaffed: 0
    };

    coverageData.forEach(item => {
      statusCounts[item.status]++;
    });

    setStats({
      totalShifts: shifts.length,
      fullyStaffed: statusCounts.full,
      partiallyStaffed: statusCounts.partial,
      unstaffed: statusCounts.empty,
      overstaffed: statusCounts.overstaffed,
      totalPositions,
      filledPositions,
      overallCoverage: totalPositions > 0 ? (filledPositions / totalPositions) * 100 : 0
    });
  };

  const toggleShiftExpansion = (shiftId: string) => {
    const newExpanded = new Set(expandedShifts);
    if (expandedShifts.has(shiftId)) {
      newExpanded.delete(shiftId);
    } else {
      newExpanded.add(shiftId);
    }
    setExpandedShifts(newExpanded);
  };

  const getFilteredCoverage = () => {
    if (filterStatus === 'all') {
      return coverage;
    }
    return coverage.filter(item => item.status === filterStatus);
  };

  const getStatusIcon = (status: CoverageStatus) => {
    switch (status) {
      case 'full':
        return <CheckCircleIcon className="h-5 w-5 text-green-500" />;
      case 'partial':
        return <ExclamationTriangleIcon className="h-5 w-5 text-yellow-500" />;
      case 'empty':
        return <XCircleIcon className="h-5 w-5 text-red-500" />;
      case 'overstaffed':
        return <InformationCircleIcon className="h-5 w-5 text-blue-500" />;
      default:
        return null;
    }
  };

  const getStatusLabel = (status: CoverageStatus) => {
    switch (status) {
      case 'full':
        return 'Fully Staffed';
      case 'partial':
        return 'Partially Staffed';
      case 'empty':
        return 'Unstaffed';
      case 'overstaffed':
        return 'Overstaffed';
      default:
        return 'Unknown';
    }
  };

  const renderStatsCard = (title: string, value: number, subtitle?: string, color?: string) => (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="text-center">
        <div className={`text-3xl font-bold ${color || 'text-gray-900'}`}>
          {value}
        </div>
        <div className="text-sm font-medium text-gray-600">{title}</div>
        {subtitle && <div className="text-xs text-gray-500">{subtitle}</div>}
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
        <div className="text-red-600 mb-4">Error loading coverage data: {error}</div>
        <button
          onClick={loadCoverageData}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const filteredCoverage = getFilteredCoverage();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Coverage View</h2>
        <p className="text-gray-600">
          Monitor shift coverage and identify staffing gaps or surpluses.
        </p>
      </div>

      {/* Statistics Overview */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {renderStatsCard('Total Shifts', stats.totalShifts)}
          {renderStatsCard('Fully Staffed', stats.fullyStaffed, undefined, 'text-green-600')}
          {renderStatsCard('Partial', stats.partiallyStaffed, undefined, 'text-yellow-600')}
          {renderStatsCard('Unstaffed', stats.unstaffed, undefined, 'text-red-600')}
          {renderStatsCard(
            'Overall Coverage', 
            Math.round(stats.overallCoverage), 
            `${stats.filledPositions}/${stats.totalPositions} positions`,
            stats.overallCoverage >= 90 ? 'text-green-600' : stats.overallCoverage >= 70 ? 'text-yellow-600' : 'text-red-600'
          )}
        </div>
      )}

      {/* Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-gray-50 p-4 rounded-lg">
        <div className="flex items-center space-x-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Filter by Status
            </label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as CoverageStatus | 'all')}
              className="border-gray-300 rounded-md text-sm"
            >
              <option value="all">All Shifts</option>
              <option value="empty">Unstaffed</option>
              <option value="partial">Partially Staffed</option>
              <option value="full">Fully Staffed</option>
              <option value="overstaffed">Overstaffed</option>
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Sort by
            </label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'date' | 'coverage')}
              className="border-gray-300 rounded-md text-sm"
            >
              <option value="date">Date</option>
              <option value="coverage">Coverage %</option>
            </select>
          </div>
        </div>

        <div className="text-sm text-gray-600">
          Showing {filteredCoverage.length} of {coverage.length} shifts
        </div>
      </div>

      {/* Coverage List */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        {filteredCoverage.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            {filterStatus === 'all' ? 'No shifts found.' : `No ${filterStatus} shifts found.`}
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {filteredCoverage.map((item) => {
              const isExpanded = expandedShifts.has(item.shift.id);
              
              return (
                <div key={item.shift.id} className="hover:bg-gray-50">
                  {/* Shift Header */}
                  <div 
                    className="p-6 cursor-pointer"
                    onClick={() => toggleShiftExpansion(item.shift.id)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        <div className="flex items-center">
                          {isExpanded ? (
                            <ChevronDownIcon className="h-5 w-5 text-gray-400" />
                          ) : (
                            <ChevronRightIcon className="h-5 w-5 text-gray-400" />
                          )}
                        </div>
                        
                        <div 
                          className="w-4 h-4 rounded"
                          style={{ backgroundColor: getShiftColor(item.shift.shift_type) }}
                        />
                        
                        <div>
                          <div className="text-lg font-medium text-gray-900">
                            {item.shift.shift_type}
                          </div>
                          <div className="text-sm text-gray-500">
                            {formatDate(new Date(item.shift.start_time))} • {' '}
                            {formatTime(item.shift.start_time)} - {formatTime(item.shift.end_time)}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-4">
                        {/* Coverage Progress Bar */}
                        <div className="w-32">
                          <div className="flex justify-between text-xs text-gray-600 mb-1">
                            <span>{item.filledPositions}/{item.requiredPositions}</span>
                            <span>{Math.round(item.coveragePercentage)}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className={`h-2 rounded-full transition-all duration-200 ${
                                item.status === 'full' ? 'bg-green-500' :
                                item.status === 'partial' ? 'bg-yellow-500' :
                                item.status === 'empty' ? 'bg-gray-300' :
                                'bg-blue-500'
                              }`}
                              style={{ 
                                width: `${Math.min(100, item.coveragePercentage)}%` 
                              }}
                            />
                          </div>
                        </div>

                        {/* Status Badge */}
                        <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getCoverageStatusColor(item.status)}`}>
                          {getStatusIcon(item.status)}
                          <span className="ml-2">{getStatusLabel(item.status)}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Expanded Details */}
                  {isExpanded && (
                    <div className="px-6 pb-6 bg-gray-50">
                      <div className="border-t pt-4">
                        <h4 className="text-sm font-medium text-gray-900 mb-3">
                          Assigned Staff ({item.assignments.length})
                        </h4>
                        
                        {item.assignments.length === 0 ? (
                          <div className="text-sm text-gray-500 italic">
                            No staff assigned to this shift.
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                            {item.assignments.map((assignment) => (
                              <div
                                key={assignment.id}
                                className="bg-white rounded-lg border p-3"
                              >
                                <div className="font-medium text-gray-900">
                                  {assignment.lead?.name || 'Unknown Lead'}
                                </div>
                                <div className="text-sm text-gray-600">
                                  {assignment.position}
                                </div>
                              </div>
                            ))}
                          </div>
                        )}

                        {/* Show available positions */}
                        {item.filledPositions < item.requiredPositions && (
                          <div className="mt-4">
                            <div className="text-sm font-medium text-gray-900 mb-2">
                              Available Positions ({item.requiredPositions - item.filledPositions})
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                              {Array.from({ length: item.requiredPositions - item.filledPositions }, (_, i) => (
                                <div
                                  key={i}
                                  className="bg-red-50 border border-red-200 rounded-lg p-3 text-center"
                                >
                                  <div className="text-sm text-red-700 font-medium">
                                    Position Available
                                  </div>
                                  <div className="text-xs text-red-600">
                                    Needs assignment
                                  </div>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Coverage Insights */}
      {stats && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Coverage Insights</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-3">Staffing Status</h4>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Fully Staffed</span>
                  <span className="text-sm font-medium text-green-600">
                    {stats.fullyStaffed} shifts ({Math.round((stats.fullyStaffed / stats.totalShifts) * 100)}%)
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Partially Staffed</span>
                  <span className="text-sm font-medium text-yellow-600">
                    {stats.partiallyStaffed} shifts ({Math.round((stats.partiallyStaffed / stats.totalShifts) * 100)}%)
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Unstaffed</span>
                  <span className="text-sm font-medium text-red-600">
                    {stats.unstaffed} shifts ({Math.round((stats.unstaffed / stats.totalShifts) * 100)}%)
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Overstaffed</span>
                  <span className="text-sm font-medium text-blue-600">
                    {stats.overstaffed} shifts ({Math.round((stats.overstaffed / stats.totalShifts) * 100)}%)
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-3">Position Summary</h4>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Total Positions</span>
                  <span className="text-sm font-medium">{stats.totalPositions}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Filled Positions</span>
                  <span className="text-sm font-medium text-green-600">{stats.filledPositions}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Open Positions</span>
                  <span className="text-sm font-medium text-red-600">
                    {stats.totalPositions - stats.filledPositions}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-600">Coverage Rate</span>
                  <span className={`text-sm font-medium ${
                    stats.overallCoverage >= 90 ? 'text-green-600' : 
                    stats.overallCoverage >= 70 ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {Math.round(stats.overallCoverage)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}