'use client';

import React, { useState, useEffect } from 'react';
import { 
  PlusIcon,
  PencilIcon,
  TrashIcon,
  ArrowPathIcon,
  ExclamationTriangleIcon,
  CheckCircleIcon,
  LockClosedIcon,
  LockOpenIcon,
  SparklesIcon,
  CogIcon,
  ChartBarIcon
} from '@heroicons/react/24/outline';
import { ScheduleDisplayAssignment } from '@/types/schedule-display';
import { Shift, ShiftLead } from '@/types/scheduling';
import { ScheduleDisplayService } from '@/lib/schedule-display-service';
import { 
  formatDate, 
  formatTime, 
  getShiftColor,
  getPositionColor 
} from '@/lib/schedule-utils';
import AutoSchedulingPanel from './AutoSchedulingPanel';
import ScheduleMetrics from './ScheduleMetrics';

interface AssignmentEditModal {
  isOpen: boolean;
  assignment?: ScheduleDisplayAssignment;
  shift?: Shift;
  mode: 'create' | 'edit';
}

export default function ScheduleManagement() {
  const [assignments, setAssignments] = useState<ScheduleDisplayAssignment[]>([]);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [leads, setLeads] = useState<ShiftLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [editModal, setEditModal] = useState<AssignmentEditModal>({ isOpen: false, mode: 'create' });
  const [selectedAssignments, setSelectedAssignments] = useState<Set<string>>(new Set());
  const [isScheduleLocked, setIsScheduleLocked] = useState(false);
  
  // Auto-scheduling state
  const [showAutoScheduling, setShowAutoScheduling] = useState(false);
  const [autoSchedulingEnabled, setAutoSchedulingEnabled] = useState(false);
  const [generationInProgress, setGenerationInProgress] = useState(false);
  const [lastGenerationResult, setLastGenerationResult] = useState<{
    schedule?: {
      assignments: Array<{ shiftId: string; leadId: string; confidence: number; }>;
      fitness?: number;
      metrics: {
        coverageRate: number;
        preferenceScore: number;
        workloadBalance: number;
        constraintViolations: number;
      };
    };
    warnings?: string[];
    executionTime?: number;
  } | null>(null);
  const [showMetrics, setShowMetrics] = useState(false);

  const scheduleService = new ScheduleDisplayService();

  useEffect(() => {
    loadScheduleData();
  }, []);

  const loadScheduleData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      const [assignmentsData, shiftsData, leadsData] = await Promise.all([
        scheduleService.getScheduleAssignments(),
        scheduleService.getAllShifts(),
        scheduleService.getAllLeads()
      ]);
      
      setAssignments(assignmentsData);
      setShifts(shiftsData);
      setLeads(leadsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load schedule data');
    } finally {
      setLoading(false);
    }
  };

  const openCreateModal = (shift?: Shift) => {
    setEditModal({
      isOpen: true,
      mode: 'create',
      shift
    });
  };

  const openEditModal = (assignment: ScheduleDisplayAssignment) => {
    setEditModal({
      isOpen: true,
      mode: 'edit',
      assignment
    });
  };

  const closeModal = () => {
    setEditModal({ isOpen: false, mode: 'create' });
  };

  const handleSaveAssignment = async (assignmentData: Partial<ScheduleDisplayAssignment>) => {
    try {
      if (editModal.mode === 'create') {
        await scheduleService.createAssignment(assignmentData as Omit<ScheduleDisplayAssignment, 'id' | 'created_at' | 'updated_at'>);
      } else if (editModal.assignment?.id) {
        await scheduleService.updateAssignment(editModal.assignment.id, assignmentData);
      }
      
      await loadScheduleData();
      closeModal();
    } catch (err) {
      alert('Failed to save assignment: ' + (err instanceof Error ? err.message : 'Unknown error'));
    }
  };

  const handleDeleteAssignment = async (assignmentId: string) => {
    if (!confirm('Are you sure you want to delete this assignment?')) return;
    
    try {
      await scheduleService.deleteAssignment(assignmentId);
      await loadScheduleData();
    } catch (err) {
      alert('Failed to delete assignment: ' + (err instanceof Error ? err.message : 'Unknown error'));
    }
  };

  const handleBulkDelete = async () => {
    if (selectedAssignments.size === 0) return;
    
    if (!confirm(`Are you sure you want to delete ${selectedAssignments.size} assignments?`)) return;
    
    try {
      await Promise.all(
        Array.from(selectedAssignments).map(id => scheduleService.deleteAssignment(id))
      );
      setSelectedAssignments(new Set());
      await loadScheduleData();
    } catch (err) {
      alert('Failed to delete assignments: ' + (err instanceof Error ? err.message : 'Unknown error'));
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

  const getUnassignedShifts = () => {
    const assignedShiftIds = new Set(assignments.map(a => a.shift_id));
    return shifts.filter(shift => {
      const assignedCount = assignments.filter(a => a.shift_id === shift.id).length;
      return assignedCount < shift.positions_available;
    });
  };

  const getAssignmentsForShift = (shiftId: string) => {
    return assignments.filter(a => a.shift_id === shiftId);
  };

  // Auto-scheduling functions
  const handleGenerateSchedule = async (options: {
    algorithm?: string;
    maxIterations?: number;
    timeoutMs?: number;
    dateRange?: { start: Date; end: Date; };
    optimizationGoals?: Array<{ type: string; weight: number; }>;
    constraints?: Array<{ type: string; value: number | string[]; }>;
  }) => {
    try {
      setGenerationInProgress(true);
      setError(null);

      // Prepare the scheduling request
      const response = await fetch('/api/schedule/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          request: {
            shifts: shifts.map(shift => ({
              id: shift.id,
              teamId: 'default',
              timeRange: {
                start: new Date(shift.start_time),
                end: new Date(shift.end_time)
              },
              requiredLeads: shift.positions_available,
              priority: 3
            })),
            leads: leads.map(lead => ({
              id: lead.id,
              name: lead.name,
              email: lead.email || `${lead.name.toLowerCase().replace(' ', '.')}@example.com`,
              teamIds: ['default'],
              experience: 5,
              skills: [],
              maxShiftsPerWeek: 20,
              minRestHoursBetweenShifts: 8
            })),
            preferences: [],
            availabilities: [],
            startDate: options.dateRange?.start || new Date(),
            endDate: options.dateRange?.end || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
          },
          options: {
            algorithm: options.algorithm || 'greedy',
            maxIterations: options.maxIterations || 1000,
            timeoutMs: options.timeoutMs || 30000
          }
        }),
      });

      const result = await response.json();

      if (result.success) {
        setLastGenerationResult(result.data);
        // You could automatically apply the schedule here if desired
        // await applyGeneratedSchedule(result.data.schedule);
      } else {
        throw new Error(result.error || 'Schedule generation failed');
      }

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate schedule');
    } finally {
      setGenerationInProgress(false);
    }
  };

  const applyGeneratedSchedule = async (schedule: {
    assignments?: Array<{ shiftId: string; leadId: string; }>;
  }) => {
    try {
      setLoading(true);
      
      // Clear existing assignments if requested
      if (selectedAssignments.size > 0) {
        await Promise.all(
          Array.from(selectedAssignments).map(id => scheduleService.deleteAssignment(id))
        );
      }

      // Apply new assignments
      if (schedule?.assignments) {
        await Promise.all(
          schedule.assignments.map((assignment: any) => {
            return scheduleService.createAssignment({
              shift_id: assignment.shiftId,
              user_id: assignment.leadId,
              position: 'Shift Lead A', // Default position
              is_auto_generated: true
            });
          })
        );
      }

      // Reload schedule data
      await loadScheduleData();
      setSelectedAssignments(new Set());
      
    } catch (err) {
      setError('Failed to apply generated schedule: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setLoading(false);
    }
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
        <div className="text-red-600 mb-4">Error loading schedule data: {error}</div>
        <button
          onClick={loadScheduleData}
          className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const unassignedShifts = getUnassignedShifts();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Schedule Management</h2>
          <p className="text-gray-600">
            Manually adjust schedule assignments, add or remove assignments.
          </p>
        </div>
        
        <div className="flex space-x-2">
          <button
            onClick={() => setShowMetrics(!showMetrics)}
            className="inline-flex items-center px-3 py-2 border border-gray-300 rounded-md text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
          >
            <ChartBarIcon className="h-4 w-4 mr-2" />
            Metrics
          </button>
          
          <button
            onClick={() => setShowAutoScheduling(!showAutoScheduling)}
            disabled={isScheduleLocked}
            className={`inline-flex items-center px-3 py-2 border rounded-md text-sm font-medium ${
              autoSchedulingEnabled 
                ? 'text-blue-700 bg-blue-50 border-blue-300 hover:bg-blue-100'
                : 'text-gray-700 bg-white border-gray-300 hover:bg-gray-50'
            } disabled:opacity-50 disabled:cursor-not-allowed`}
          >
            <SparklesIcon className="h-4 w-4 mr-2" />
            Auto-Schedule
          </button>
          
          <button
            onClick={() => setIsScheduleLocked(!isScheduleLocked)}
            className={`inline-flex items-center px-3 py-2 border rounded-md text-sm font-medium ${
              isScheduleLocked 
                ? 'text-red-700 bg-red-50 border-red-300 hover:bg-red-100'
                : 'text-green-700 bg-green-50 border-green-300 hover:bg-green-100'
            }`}
          >
            {isScheduleLocked ? (
              <>
                <LockClosedIcon className="h-4 w-4 mr-2" />
                Locked
              </>
            ) : (
              <>
                <LockOpenIcon className="h-4 w-4 mr-2" />
                Unlocked
              </>
            )}
          </button>
          
          <button
            onClick={() => openCreateModal()}
            disabled={isScheduleLocked}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <PlusIcon className="h-4 w-4 mr-2" />
            Add Assignment
          </button>
          
          {selectedAssignments.size > 0 && (
            <button
              onClick={handleBulkDelete}
              disabled={isScheduleLocked}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <TrashIcon className="h-4 w-4 mr-2" />
              Delete ({selectedAssignments.size})
            </button>
          )}
        </div>
      </div>

      {/* Schedule Lock Warning */}
      {isScheduleLocked && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
          <div className="flex">
            <ExclamationTriangleIcon className="h-5 w-5 text-yellow-400" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-yellow-800">Schedule Locked</h3>
              <div className="mt-1 text-sm text-yellow-700">
                The schedule is currently locked. Unlock it to make changes.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Unassigned Shifts Alert */}
      {unassignedShifts.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-md p-4">
          <div className="flex">
            <ExclamationTriangleIcon className="h-5 w-5 text-red-400" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-red-800">
                {unassignedShifts.length} shifts need attention
              </h3>
              <div className="mt-1 text-sm text-red-700">
                Some shifts are not fully staffed. Review the coverage below.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Auto-scheduling Panel */}
      {showAutoScheduling && (
        <AutoSchedulingPanel
          isOpen={showAutoScheduling}
          onClose={() => setShowAutoScheduling(false)}
          onGenerate={handleGenerateSchedule}
          onApply={applyGeneratedSchedule}
          generationInProgress={generationInProgress}
          lastResult={lastGenerationResult}
        />
      )}

      {/* Schedule Metrics */}
      {showMetrics && (
        <ScheduleMetrics
          assignments={assignments}
          shifts={shifts}
          leads={leads}
          lastGenerationResult={lastGenerationResult}
        />
      )}

      {/* Generation in Progress */}
      {generationInProgress && (
        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
          <div className="flex items-center">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600 mr-3"></div>
            <div>
              <h3 className="text-sm font-medium text-blue-800">Generating Schedule</h3>
              <div className="mt-1 text-sm text-blue-700">
                Please wait while we optimize your schedule...
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Current Assignments */}
      <div className="bg-white shadow rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Current Assignments</h3>
        </div>
        
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <input
                    type="checkbox"
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    checked={assignments.length > 0 && assignments.every(a => a.id && selectedAssignments.has(a.id))}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedAssignments(new Set(assignments.map(a => a.id).filter(Boolean) as string[]));
                      } else {
                        setSelectedAssignments(new Set());
                      }
                    }}
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Shift
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Lead
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Position
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {assignments.map((assignment) => (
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
                      <div className="flex items-center">
                        <div 
                          className="w-3 h-3 rounded mr-3"
                          style={{ backgroundColor: getShiftColor(assignment.shift.shift_type) }}
                        />
                        <div>
                          <div className="text-sm font-medium text-gray-900">
                            {assignment.shift.shift_type}
                          </div>
                          <div className="text-sm text-gray-500">
                            {formatDate(new Date(assignment.shift.start_time))}
                          </div>
                          <div className="text-xs text-gray-500">
                            {formatTime(assignment.shift.start_time)} - {formatTime(assignment.shift.end_time)}
                          </div>
                        </div>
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
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium space-x-2">
                    <button
                      onClick={() => openEditModal(assignment)}
                      disabled={isScheduleLocked}
                      className="text-blue-600 hover:text-blue-900 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <PencilIcon className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => assignment.id && handleDeleteAssignment(assignment.id)}
                      disabled={isScheduleLocked}
                      className="text-red-600 hover:text-red-900 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <TrashIcon className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Shifts Needing Coverage */}
      {unassignedShifts.length > 0 && (
        <div className="bg-white shadow rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-medium text-gray-900">Shifts Needing Coverage</h3>
          </div>
          
          <div className="divide-y divide-gray-200">
            {unassignedShifts.map((shift) => {
              const currentAssignments = getAssignmentsForShift(shift.id);
              const openPositions = shift.positions_available - currentAssignments.length;
              
              return (
                <div key={shift.id} className="p-6">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <div 
                        className="w-4 h-4 rounded mr-3"
                        style={{ backgroundColor: getShiftColor(shift.shift_type) }}
                      />
                      <div>
                        <div className="text-lg font-medium text-gray-900">
                          {shift.shift_type}
                        </div>
                        <div className="text-sm text-gray-500">
                          {formatDate(new Date(shift.start_time))} • {' '}
                          {formatTime(shift.start_time)} - {formatTime(shift.end_time)}
                        </div>
                        <div className="text-sm text-red-600">
                          {openPositions} position{openPositions !== 1 ? 's' : ''} needed
                        </div>
                      </div>
                    </div>
                    
                    <button
                      onClick={() => openCreateModal(shift)}
                      disabled={isScheduleLocked}
                      className="inline-flex items-center px-3 py-2 border border-transparent text-sm leading-4 font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <PlusIcon className="h-4 w-4 mr-1" />
                      Assign Lead
                    </button>
                  </div>
                  
                  {currentAssignments.length > 0 && (
                    <div className="mt-4">
                      <div className="text-sm text-gray-700 mb-2">Current assignments:</div>
                      <div className="flex flex-wrap gap-2">
                        {currentAssignments.map((assignment) => (
                          <span
                            key={assignment.id}
                            className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800"
                          >
                            {assignment.lead?.name} ({assignment.position})
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Assignment Edit Modal */}
      <AssignmentModal
        isOpen={editModal.isOpen}
        onClose={closeModal}
        onSave={handleSaveAssignment}
        assignment={editModal.assignment}
        shift={editModal.shift}
        mode={editModal.mode}
        shifts={shifts}
        leads={leads}
      />
    </div>
  );
}

// Assignment Modal Component
interface AssignmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (assignment: Partial<ScheduleDisplayAssignment>) => void;
  assignment?: ScheduleDisplayAssignment;
  shift?: Shift;
  mode: 'create' | 'edit';
  shifts: Shift[];
  leads: ShiftLead[];
}

function AssignmentModal({ isOpen, onClose, onSave, assignment, shift, mode, shifts, leads }: AssignmentModalProps) {
  const [formData, setFormData] = useState({
    shift_id: shift?.id || assignment?.shift_id || '',
    user_id: assignment?.user_id || '',
    position: assignment?.position || 'Shift Lead A'
  });

  useEffect(() => {
    if (isOpen) {
      setFormData({
        shift_id: shift?.id || assignment?.shift_id || '',
        user_id: assignment?.user_id || '',
        position: assignment?.position || 'Shift Lead A'
      });
    }
  }, [isOpen, assignment, shift]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave(formData);
  };

  if (!isOpen) return null;

  const selectedShift = shifts.find(s => s.id === formData.shift_id);

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">
            {mode === 'create' ? 'Add Assignment' : 'Edit Assignment'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            ×
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Shift
            </label>
            <select
              value={formData.shift_id}
              onChange={(e) => setFormData(prev => ({ ...prev, shift_id: e.target.value }))}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
              required
            >
              <option value="">Select a shift</option>
              {shifts.map(shift => (
                <option key={shift.id} value={shift.id}>
                  {shift.shift_type} - {formatDate(new Date(shift.start_time))} {formatTime(shift.start_time)}
                </option>
              ))}
            </select>
            {selectedShift && (
              <div className="mt-1 text-xs text-gray-500">
                {formatTime(selectedShift.start_time)} - {formatTime(selectedShift.end_time)}
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Shift Lead
            </label>
            <select
              value={formData.user_id}
              onChange={(e) => setFormData(prev => ({ ...prev, user_id: e.target.value }))}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
              required
            >
              <option value="">Select a lead</option>
              {leads.map(lead => (
                <option key={lead.id} value={lead.id}>
                  {lead.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Position
            </label>
            <select
              value={formData.position}
              onChange={(e) => setFormData(prev => ({ ...prev, position: e.target.value }))}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
              required
            >
              <option value="Shift Lead A">Shift Lead A</option>
              <option value="Shift Lead B">Shift Lead B</option>
            </select>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700"
            >
              {mode === 'create' ? 'Create' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}