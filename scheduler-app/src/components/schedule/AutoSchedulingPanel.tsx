'use client';

import React, { useState } from 'react';
import {
  XMarkIcon,
  PlayIcon,
  CheckIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  ChartBarIcon,
  ClockIcon,
  CogIcon
} from '@heroicons/react/24/outline';

interface AutoSchedulingPanelProps {
  isOpen: boolean;
  onClose: () => void;
  onGenerate: (options: {
    algorithm?: string;
    maxIterations?: number;
    timeoutMs?: number;
    dateRange?: { start: Date; end: Date; };
    optimizationGoals?: Array<{ type: string; weight: number; }>;
    constraints?: Array<{ type: string; value: number | string[]; }>;
  }) => void;
  onApply: (schedule: {
    assignments?: Array<{ shiftId: string; leadId: string; }>;
  }) => void;
  generationInProgress: boolean;
  lastResult: {
    schedule?: {
      assignments?: Array<{ shiftId: string; leadId: string; confidence: number; }>;
      fitness?: number;
      metrics?: {
        coverageRate: number;
        preferenceScore: number;
        workloadBalance: number;
        constraintViolations: number;
      };
    };
    warnings?: string[];
    executionTime?: number;
  } | null;
}

export default function AutoSchedulingPanel({
  isOpen,
  onClose,
  onGenerate,
  onApply,
  generationInProgress,
  lastResult
}: AutoSchedulingPanelProps) {
  const [algorithm, setAlgorithm] = useState<'greedy' | 'genetic' | 'hybrid'>('greedy');
  const [maxIterations, setMaxIterations] = useState(1000);
  const [timeoutMs, setTimeoutMs] = useState(30000);
  const [dateRange, setDateRange] = useState({
    start: new Date().toISOString().split('T')[0],
    end: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  });
  const [optimizationGoals, setOptimizationGoals] = useState({
    maximize_preferences: 0.3,
    balance_workload: 0.3,
    minimize_gaps: 0.2,
    maximize_coverage: 0.2
  });
  const [constraints, setConstraints] = useState({
    maxConsecutiveShifts: 3,
    minRestHours: 8,
    maxWeeklyHours: 40
  });

  const handleGenerate = () => {
    const options = {
      algorithm,
      maxIterations,
      timeoutMs,
      dateRange: {
        start: new Date(dateRange.start),
        end: new Date(dateRange.end)
      },
      optimizationGoals: Object.entries(optimizationGoals).map(([type, weight]) => ({
        type,
        weight
      })),
      constraints: [
        { type: 'max_consecutive_shifts', value: constraints.maxConsecutiveShifts },
        { type: 'min_rest_hours', value: constraints.minRestHours },
        { type: 'max_weekly_hours', value: constraints.maxWeeklyHours }
      ]
    };
    onGenerate(options);
  };

  if (!isOpen) return null;

  return (
    <div className="bg-white shadow rounded-lg overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
        <div className="flex items-center">
          <CogIcon className="h-5 w-5 text-blue-600 mr-2" />
          <h3 className="text-lg font-medium text-gray-900">Auto-Scheduling Configuration</h3>
        </div>
        <button
          onClick={onClose}
          className="text-gray-400 hover:text-gray-600"
        >
          <XMarkIcon className="h-5 w-5" />
        </button>
      </div>

      <div className="p-6 space-y-6">
        {/* Algorithm Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Scheduling Algorithm
          </label>
          <div className="grid grid-cols-3 gap-3">
            <button
              onClick={() => setAlgorithm('greedy')}
              className={`p-3 border rounded-lg text-sm text-left ${
                algorithm === 'greedy'
                  ? 'border-blue-500 bg-blue-50 text-blue-900'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="font-medium">Greedy</div>
              <div className="text-xs text-gray-500 mt-1">Fast, good results</div>
            </button>
            <button
              onClick={() => setAlgorithm('genetic')}
              className={`p-3 border rounded-lg text-sm text-left ${
                algorithm === 'genetic'
                  ? 'border-blue-500 bg-blue-50 text-blue-900'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="font-medium">Genetic</div>
              <div className="text-xs text-gray-500 mt-1">Optimal, slower</div>
            </button>
            <button
              onClick={() => setAlgorithm('hybrid')}
              className={`p-3 border rounded-lg text-sm text-left ${
                algorithm === 'hybrid'
                  ? 'border-blue-500 bg-blue-50 text-blue-900'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="font-medium">Hybrid</div>
              <div className="text-xs text-gray-500 mt-1">Balanced approach</div>
            </button>
          </div>
        </div>

        {/* Date Range */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Date
            </label>
            <input
              type="date"
              value={dateRange.start}
              onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Date
            </label>
            <input
              type="date"
              value={dateRange.end}
              onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
            />
          </div>
        </div>

        {/* Optimization Goals */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Optimization Priorities
          </label>
          <div className="space-y-3">
            {Object.entries(optimizationGoals).map(([goal, weight]) => (
              <div key={goal} className="flex items-center justify-between">
                <span className="text-sm text-gray-700 capitalize">
                  {goal.replace(/_/g, ' ')}
                </span>
                <div className="flex items-center space-x-2">
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.1"
                    value={weight}
                    onChange={(e) => setOptimizationGoals(prev => ({
                      ...prev,
                      [goal]: parseFloat(e.target.value)
                    }))}
                    className="w-24"
                  />
                  <span className="text-sm text-gray-500 w-8">
                    {(weight * 100).toFixed(0)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Constraints */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-3">
            Scheduling Constraints
          </label>
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                Max Consecutive Shifts
              </label>
              <input
                type="number"
                min="1"
                max="7"
                value={constraints.maxConsecutiveShifts}
                onChange={(e) => setConstraints(prev => ({
                  ...prev,
                  maxConsecutiveShifts: parseInt(e.target.value)
                }))}
                className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                Min Rest Hours
              </label>
              <input
                type="number"
                min="4"
                max="24"
                value={constraints.minRestHours}
                onChange={(e) => setConstraints(prev => ({
                  ...prev,
                  minRestHours: parseInt(e.target.value)
                }))}
                className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-500 mb-1">
                Max Weekly Hours
              </label>
              <input
                type="number"
                min="20"
                max="60"
                value={constraints.maxWeeklyHours}
                onChange={(e) => setConstraints(prev => ({
                  ...prev,
                  maxWeeklyHours: parseInt(e.target.value)
                }))}
                className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Advanced Settings */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Max Iterations
            </label>
            <input
              type="number"
              min="100"
              max="10000"
              step="100"
              value={maxIterations}
              onChange={(e) => setMaxIterations(parseInt(e.target.value))}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              Higher values may produce better results but take longer
            </p>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Timeout (seconds)
            </label>
            <input
              type="number"
              min="10"
              max="300"
              step="10"
              value={timeoutMs / 1000}
              onChange={(e) => setTimeoutMs(parseInt(e.target.value) * 1000)}
              className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500"
            />
            <p className="text-xs text-gray-500 mt-1">
              Maximum time to spend generating schedule
            </p>
          </div>
        </div>

        {/* Results Preview */}
        {lastResult && (
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-medium text-gray-900 flex items-center">
                <ChartBarIcon className="h-4 w-4 mr-2" />
                Last Generation Results
              </h4>
              {lastResult.schedule && (
                <button
                  onClick={() => onApply(lastResult.schedule)}
                  disabled={generationInProgress}
                  className="inline-flex items-center px-3 py-1 border border-transparent text-xs font-medium rounded text-white bg-green-600 hover:bg-green-700 disabled:opacity-50"
                >
                  <CheckIcon className="h-3 w-3 mr-1" />
                  Apply Schedule
                </button>
              )}
            </div>
            
            {lastResult.schedule?.metrics && (
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-500">Coverage Rate:</span>
                  <span className="ml-2 font-medium">
                    {(lastResult.schedule.metrics.coverageRate * 100).toFixed(1)}%
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Preference Score:</span>
                  <span className="ml-2 font-medium">
                    {(lastResult.schedule.metrics.preferenceScore * 100).toFixed(1)}%
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Workload Balance:</span>
                  <span className="ml-2 font-medium">
                    {lastResult.schedule.metrics.workloadBalance.toFixed(2)}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Violations:</span>
                  <span className={`ml-2 font-medium ${
                    lastResult.schedule.metrics.constraintViolations > 0 ? 'text-red-600' : 'text-green-600'
                  }`}>
                    {lastResult.schedule.metrics.constraintViolations}
                  </span>
                </div>
              </div>
            )}

            {lastResult.warnings && lastResult.warnings.length > 0 && (
              <div className="mt-3 p-2 bg-yellow-50 border border-yellow-200 rounded">
                <div className="flex items-start">
                  <ExclamationTriangleIcon className="h-4 w-4 text-yellow-600 mt-0.5 mr-2" />
                  <div className="text-xs text-yellow-800">
                    <div className="font-medium">Warnings:</div>
                    <ul className="mt-1 list-disc list-inside">
                      {lastResult.warnings.map((warning: string, index: number) => (
                        <li key={index}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-between items-center pt-4 border-t border-gray-200">
          <div className="flex items-center text-sm text-gray-500">
            <InformationCircleIcon className="h-4 w-4 mr-1" />
            Generation typically takes 10-30 seconds
          </div>
          
          <div className="flex space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleGenerate}
              disabled={generationInProgress}
              className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {generationInProgress ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Generating...
                </>
              ) : (
                <>
                  <PlayIcon className="h-4 w-4 mr-2" />
                  Generate Schedule
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}