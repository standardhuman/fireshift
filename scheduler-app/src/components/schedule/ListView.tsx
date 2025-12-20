'use client';

import React, { useState, useEffect } from 'react';
import {
  ChevronUpIcon,
  ChevronDownIcon,
  FunnelIcon,
  XMarkIcon,
  DocumentArrowDownIcon,
  PrinterIcon,
  SparklesIcon
} from '@heroicons/react/24/outline';
import { ScheduleDisplayAssignment, ScheduleFilters } from '@/types/schedule-display';
import { ScheduleDisplayService } from '@/lib/schedule-display-service';
import { 
  formatDate, 
  formatTime, 
  getShiftColor,
  getPositionColor,
  filterAssignments,
  sortAssignments,
  getFilterOptions
} from '@/lib/schedule-utils';

interface ListViewProps {
  initialFilters?: ScheduleFilters;
}

type SortField = 'date' | 'shift_type' | 'lead_name' | 'position';
type SortOrder = 'asc' | 'desc';

export default function ListView({ initialFilters }: ListViewProps) {
  const [assignments, setAssignments] = useState<ScheduleDisplayAssignment[]>([]);
  const [filteredAssignments, setFilteredAssignments] = useState<ScheduleDisplayAssignment[]>([]);
  const [selectedAssignments, setSelectedAssignments] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Filter and sort state
  const [filters, setFilters] = useState<ScheduleFilters>(initialFilters || {});
  const [showFilters, setShowFilters] = useState(false);
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  
  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(25);
  
  // Filter options
  const [filterOptions, setFilterOptions] = useState({
    shiftTypes: [] as string[],
    positions: [] as string[],
    leads: [] as { id: string; name: string }[]
  });

  const scheduleService = new ScheduleDisplayService();

  useEffect(() => {
    loadScheduleData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Apply filters and sorting when data changes
    let filtered = filterAssignments(assignments, filters);
    filtered = sortAssignments(filtered, sortField, sortOrder);
    setFilteredAssignments(filtered);
    setCurrentPage(1); // Reset to first page when filters change
  }, [assignments, filters, sortField, sortOrder]);

  useEffect(() => {
    // Update filter options when assignments change
    const options = getFilterOptions(assignments);
    setFilterOptions(options);
  }, [assignments]);

  const loadScheduleData = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await scheduleService.getScheduleAssignments();
      setAssignments(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load schedule data');
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('asc');
    }
  };

  const handleSelectAll = () => {
    const currentPageAssignments = getCurrentPageAssignments();
    const currentPageIds = new Set(currentPageAssignments.map(a => a.id).filter(Boolean) as string[]);
    
    if (currentPageIds.size > 0 && [...currentPageIds].every(id => selectedAssignments.has(id))) {
      // Deselect all current page
      const newSelected = new Set(selectedAssignments);
      currentPageIds.forEach(id => newSelected.delete(id));
      setSelectedAssignments(newSelected);
    } else {
      // Select all current page
      const newSelected = new Set(selectedAssignments);
      currentPageIds.forEach(id => newSelected.add(id));
      setSelectedAssignments(newSelected);
    }
  };

  const handleSelectAssignment = (assignmentId: string) => {
    const newSelected = new Set(selectedAssignments);
    if (selectedAssignments.has(assignmentId)) {
      newSelected.delete(assignmentId);
    } else {
      newSelected.add(assignmentId);
    }
    setSelectedAssignments(newSelected);
  };

  const clearFilters = () => {
    setFilters({});
    setShowFilters(false);
  };

  const getCurrentPageAssignments = () => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredAssignments.slice(startIndex, endIndex);
  };

  const totalPages = Math.ceil(filteredAssignments.length / itemsPerPage);

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) return null;
    return sortOrder === 'asc' ? (
      <ChevronUpIcon className="h-4 w-4" />
    ) : (
      <ChevronDownIcon className="h-4 w-4" />
    );
  };

  const renderFilters = () => {
    if (!showFilters) return null;

    return (
      <div className="bg-gray-50 border-b border-gray-200 p-4">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Date Range Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Date Range
            </label>
            <div className="space-y-2">
              <input
                type="date"
                className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                value={filters.dateRange?.start?.toISOString().split('T')[0] || ''}
                onChange={(e) => {
                  const startDate = e.target.value ? new Date(e.target.value) : undefined;
                  setFilters(prev => ({
                    ...prev,
                    dateRange: startDate ? { 
                      start: startDate, 
                      end: prev.dateRange?.end || new Date() 
                    } : undefined
                  }));
                }}
              />
              <input
                type="date"
                className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                value={filters.dateRange?.end?.toISOString().split('T')[0] || ''}
                onChange={(e) => {
                  const endDate = e.target.value ? new Date(e.target.value) : undefined;
                  setFilters(prev => ({
                    ...prev,
                    dateRange: endDate ? { 
                      start: prev.dateRange?.start || new Date(), 
                      end: endDate 
                    } : undefined
                  }));
                }}
              />
            </div>
          </div>

          {/* Shift Type Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Shift Types
            </label>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {filterOptions.shiftTypes.map(shiftType => (
                <label key={shiftType} className="flex items-center">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    checked={filters.shiftTypes?.includes(shiftType) || false}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setFilters(prev => {
                        const current = prev.shiftTypes || [];
                        return {
                          ...prev,
                          shiftTypes: checked 
                            ? [...current, shiftType]
                            : current.filter(t => t !== shiftType)
                        };
                      });
                    }}
                  />
                  <span className="ml-2 text-sm text-gray-700 flex items-center">
                    <div 
                      className="w-3 h-3 rounded mr-2"
                      style={{ backgroundColor: getShiftColor(shiftType) }}
                    />
                    {shiftType}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* Position Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Positions
            </label>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {filterOptions.positions.map(position => (
                <label key={position} className="flex items-center">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    checked={filters.positions?.includes(position) || false}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setFilters(prev => {
                        const current = prev.positions || [];
                        return {
                          ...prev,
                          positions: checked 
                            ? [...current, position]
                            : current.filter(p => p !== position)
                        };
                      });
                    }}
                  />
                  <span className="ml-2 text-sm text-gray-700">{position}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Lead Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Shift Leads
            </label>
            <div className="space-y-1 max-h-32 overflow-y-auto">
              {filterOptions.leads.map(lead => (
                <label key={lead.id} className="flex items-center">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    checked={filters.leads?.includes(lead.id) || false}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setFilters(prev => {
                        const current = prev.leads || [];
                        return {
                          ...prev,
                          leads: checked 
                            ? [...current, lead.id]
                            : current.filter(l => l !== lead.id)
                        };
                      });
                    }}
                  />
                  <span className="ml-2 text-sm text-gray-700">{lead.name}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 flex justify-end space-x-2">
          <button
            onClick={clearFilters}
            className="px-3 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
          >
            Clear All
          </button>
          <button
            onClick={() => setShowFilters(false)}
            className="px-3 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
          >
            Apply Filters
          </button>
        </div>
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

  const currentPageAssignments = getCurrentPageAssignments();
  const hasFilters = Object.keys(filters).some(key => {
    const value = filters[key as keyof ScheduleFilters];
    return Array.isArray(value) ? value.length > 0 : value !== undefined;
  });

  return (
    <div className="space-y-6">
      {/* Header Controls */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div className="flex items-center space-x-4">
          <h2 className="text-xl font-semibold text-gray-900">
            Schedule List ({filteredAssignments.length} assignments)
          </h2>
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="inline-flex items-center px-2 py-1 text-xs font-medium text-red-700 bg-red-100 rounded-full hover:bg-red-200"
            >
              <XMarkIcon className="h-3 w-3 mr-1" />
              Clear Filters
            </button>
          )}
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium ${
              showFilters || hasFilters
                ? 'text-blue-700 bg-blue-50 border-blue-300'
                : 'text-gray-700 bg-white hover:bg-gray-50'
            }`}
          >
            <FunnelIcon className="h-4 w-4 mr-2" />
            Filters
          </button>
          
          <button
            onClick={() => window.print()}
            className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <PrinterIcon className="h-4 w-4 mr-2" />
            Print
          </button>
          
          <button
            disabled={selectedAssignments.size === 0}
            className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <DocumentArrowDownIcon className="h-4 w-4 mr-2" />
            Export ({selectedAssignments.size})
          </button>
        </div>
      </div>

      {/* Filters */}
      {renderFilters()}

      {/* Table */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    checked={
                      currentPageAssignments.length > 0 &&
                      currentPageAssignments.every(a => a.id && selectedAssignments.has(a.id))
                    }
                    onChange={handleSelectAll}
                  />
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('date')}
                >
                  <div className="flex items-center">
                    Date & Time
                    {renderSortIcon('date')}
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('shift_type')}
                >
                  <div className="flex items-center">
                    Shift Type
                    {renderSortIcon('shift_type')}
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('lead_name')}
                >
                  <div className="flex items-center">
                    Shift Lead
                    {renderSortIcon('lead_name')}
                  </div>
                </th>
                <th 
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                  onClick={() => handleSort('position')}
                >
                  <div className="flex items-center">
                    Position
                    {renderSortIcon('position')}
                  </div>
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Duration
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {currentPageAssignments.map((assignment) => (
                <tr 
                  key={assignment.id}
                  className={`hover:bg-gray-50 ${
                    assignment.id && selectedAssignments.has(assignment.id) ? 'bg-blue-50' : ''
                  }`}
                >
                  <td className="px-6 py-4 whitespace-nowrap">
                    {assignment.id && (
                      <input
                        type="checkbox"
                        className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                        checked={selectedAssignments.has(assignment.id)}
                        onChange={() => handleSelectAssignment(assignment.id!)}
                      />
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {assignment.shift && (
                      <div>
                        <div className="text-sm font-medium text-gray-900">
                          {formatDate(new Date(assignment.shift.start_time)).split(',')[0]}
                        </div>
                        <div className="text-sm text-gray-500">
                          {formatTime(assignment.shift.start_time)} - {formatTime(assignment.shift.end_time)}
                        </div>
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {assignment.shift && (
                      <div className="flex items-center">
                        <div 
                          className="w-3 h-3 rounded mr-2"
                          style={{ backgroundColor: getShiftColor(assignment.shift.shift_type) }}
                        />
                        <span className="text-sm font-medium text-gray-900">
                          {assignment.shift.shift_type}
                        </span>
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">
                      {assignment.lead?.name || 'Unknown'}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center space-x-2">
                      <span 
                        className="inline-flex px-2 py-1 text-xs font-medium rounded-full"
                        style={{ 
                          backgroundColor: assignment.position ? `${getPositionColor(assignment.position)}20` : undefined,
                          color: assignment.position ? getPositionColor(assignment.position) : undefined
                        }}
                      >
                        {assignment.position || 'Unassigned'}
                      </span>
                      {assignment.is_auto_generated && (
                        <span className="inline-flex items-center px-2 py-1 text-xs font-medium bg-purple-100 text-purple-800 rounded-full">
                          <SparklesIcon className="h-3 w-3 mr-1" />
                          Auto
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    {assignment.shift && (
                      <>
                        {Math.round(
                          (new Date(assignment.shift.end_time).getTime() - 
                           new Date(assignment.shift.start_time).getTime()) / 
                          (1000 * 60 * 60)
                        )} hours
                      </>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-white px-4 py-3 flex items-center justify-between border-t border-gray-200 sm:px-6">
            <div className="flex-1 flex justify-between sm:hidden">
              <button
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
                className="relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Previous
              </button>
              <button
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
                className="ml-3 relative inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Next
              </button>
            </div>
            <div className="hidden sm:flex-1 sm:flex sm:items-center sm:justify-between">
              <div className="flex items-center space-x-2">
                <p className="text-sm text-gray-700">
                  Showing{' '}
                  <span className="font-medium">
                    {(currentPage - 1) * itemsPerPage + 1}
                  </span>{' '}
                  to{' '}
                  <span className="font-medium">
                    {Math.min(currentPage * itemsPerPage, filteredAssignments.length)}
                  </span>{' '}
                  of{' '}
                  <span className="font-medium">{filteredAssignments.length}</span>{' '}
                  results
                </p>
                <select
                  value={itemsPerPage}
                  onChange={(e) => {
                    setItemsPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="border-gray-300 rounded-md text-sm"
                >
                  <option value={25}>25 per page</option>
                  <option value={50}>50 per page</option>
                  <option value={100}>100 per page</option>
                </select>
              </div>
              <div>
                <nav className="relative z-0 inline-flex rounded-md shadow-sm -space-x-px">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="relative inline-flex items-center px-2 py-2 rounded-l-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Previous
                  </button>
                  
                  {/* Page numbers */}
                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }
                    
                    return (
                      <button
                        key={pageNum}
                        onClick={() => setCurrentPage(pageNum)}
                        className={`relative inline-flex items-center px-4 py-2 border text-sm font-medium ${
                          pageNum === currentPage
                            ? 'z-10 bg-blue-50 border-blue-500 text-blue-600'
                            : 'bg-white border-gray-300 text-gray-500 hover:bg-gray-50'
                        }`}
                      >
                        {pageNum}
                      </button>
                    );
                  })}
                  
                  <button
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className="relative inline-flex items-center px-2 py-2 rounded-r-md border border-gray-300 bg-white text-sm font-medium text-gray-500 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Next
                  </button>
                </nav>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Empty State */}
      {filteredAssignments.length === 0 && (
        <div className="text-center py-12">
          <div className="text-gray-500 text-lg mb-4">
            {hasFilters ? 'No assignments match your filters.' : 'No schedule assignments found.'}
          </div>
          {hasFilters && (
            <button
              onClick={clearFilters}
              className="text-blue-600 hover:text-blue-800 font-medium"
            >
              Clear filters to show all assignments
            </button>
          )}
        </div>
      )}
    </div>
  );
}