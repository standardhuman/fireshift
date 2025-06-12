'use client';

import React, { useState } from 'react';
import { XMarkIcon } from '@heroicons/react/24/outline';
import { ScheduleDisplayAssignment, ExportOptions } from '@/types/schedule-display';
import { ExportService } from '@/lib/export-service';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  assignments: ScheduleDisplayAssignment[];
  title?: string;
}

type ExportFormat = 'csv' | 'pdf' | 'ical';

export default function ExportModal({ isOpen, onClose, assignments, title = 'Export Schedule' }: ExportModalProps) {
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>('csv');
  const [selectedFields, setSelectedFields] = useState<string[]>(['date', 'start_time', 'end_time', 'shift_type', 'lead_name', 'position']);
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({ start: '', end: '' });
  const [template, setTemplate] = useState<'compact' | 'detailed'>('detailed');
  const [isExporting, setIsExporting] = useState(false);

  const availableFields = ExportService.getAvailableFields();

  const handleFieldToggle = (fieldKey: string) => {
    setSelectedFields(prev => 
      prev.includes(fieldKey) 
        ? prev.filter(f => f !== fieldKey)
        : [...prev, fieldKey]
    );
  };

  const handleExport = async () => {
    if (assignments.length === 0) return;

    setIsExporting(true);
    
    try {
      // Filter assignments by date range if provided
      let filteredAssignments = assignments;
      if (dateRange.start && dateRange.end) {
        const startDate = new Date(dateRange.start);
        const endDate = new Date(dateRange.end);
        endDate.setHours(23, 59, 59, 999); // Include end date
        
        filteredAssignments = assignments.filter(assignment => {
          if (!assignment.shift) return false;
          const shiftDate = new Date(assignment.shift.start_time);
          return shiftDate >= startDate && shiftDate <= endDate;
        });
      }

      const exportOptions: ExportOptions = {
        format: selectedFormat,
        includeFields: selectedFields,
        template,
        dateRange: dateRange.start && dateRange.end ? {
          start: new Date(dateRange.start),
          end: new Date(dateRange.end)
        } : undefined
      };

      switch (selectedFormat) {
        case 'csv':
          ExportService.exportToCSV(filteredAssignments, exportOptions);
          break;
        case 'pdf':
          await ExportService.exportToPDF(filteredAssignments, exportOptions);
          break;
        case 'ical':
          ExportService.exportToICal(filteredAssignments, exportOptions);
          break;
      }

      onClose();
    } catch (error) {
      console.error('Export failed:', error);
      alert('Export failed. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  const getFilteredCount = () => {
    if (!dateRange.start || !dateRange.end) {
      return assignments.length;
    }

    const startDate = new Date(dateRange.start);
    const endDate = new Date(dateRange.end);
    endDate.setHours(23, 59, 59, 999);

    return assignments.filter(assignment => {
      if (!assignment.shift) return false;
      const shiftDate = new Date(assignment.shift.start_time);
      return shiftDate >= startDate && shiftDate <= endDate;
    }).length;
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-gray-600 bg-opacity-50 overflow-y-auto h-full w-full z-50">
      <div className="relative top-20 mx-auto p-5 border w-96 shadow-lg rounded-md bg-white">
        {/* Header */}
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-medium text-gray-900">{title}</h3>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <XMarkIcon className="h-6 w-6" />
          </button>
        </div>

        <div className="space-y-6">
          {/* Format Selection */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Export Format
            </label>
            <div className="space-y-2">
              <label className="flex items-center">
                <input
                  type="radio"
                  name="format"
                  value="csv"
                  checked={selectedFormat === 'csv'}
                  onChange={(e) => setSelectedFormat(e.target.value as ExportFormat)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                />
                <span className="ml-2 text-sm text-gray-700">
                  CSV (Excel compatible)
                </span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="format"
                  value="pdf"
                  checked={selectedFormat === 'pdf'}
                  onChange={(e) => setSelectedFormat(e.target.value as ExportFormat)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                />
                <span className="ml-2 text-sm text-gray-700">
                  PDF (Printable document)
                </span>
              </label>
              <label className="flex items-center">
                <input
                  type="radio"
                  name="format"
                  value="ical"
                  checked={selectedFormat === 'ical'}
                  onChange={(e) => setSelectedFormat(e.target.value as ExportFormat)}
                  className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                />
                <span className="ml-2 text-sm text-gray-700">
                  iCal (Calendar file)
                </span>
              </label>
            </div>
          </div>

          {/* Date Range Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Date Range (optional)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange(prev => ({ ...prev, start: e.target.value }))}
                className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm"
                placeholder="Start date"
              />
              <input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange(prev => ({ ...prev, end: e.target.value }))}
                className="block w-full border-gray-300 rounded-md shadow-sm focus:ring-blue-500 focus:border-blue-500 text-sm"
                placeholder="End date"
              />
            </div>
          </div>

          {/* CSV Fields Selection */}
          {selectedFormat === 'csv' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Include Fields
              </label>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {availableFields.map(field => (
                  <label key={field.key} className="flex items-center">
                    <input
                      type="checkbox"
                      checked={selectedFields.includes(field.key)}
                      onChange={() => handleFieldToggle(field.key)}
                      className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                    />
                    <span className="ml-2 text-sm text-gray-700">
                      {field.label}
                      {field.description && (
                        <span className="text-gray-500 text-xs block ml-0">
                          {field.description}
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          )}

          {/* PDF Template Selection */}
          {selectedFormat === 'pdf' && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Template
              </label>
              <div className="space-y-2">
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="template"
                    value="detailed"
                    checked={template === 'detailed'}
                    onChange={(e) => setTemplate(e.target.value as 'compact' | 'detailed')}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    Detailed (grouped by date)
                  </span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    name="template"
                    value="compact"
                    checked={template === 'compact'}
                    onChange={(e) => setTemplate(e.target.value as 'compact' | 'detailed')}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300"
                  />
                  <span className="ml-2 text-sm text-gray-700">
                    Compact (simple table)
                  </span>
                </label>
              </div>
            </div>
          )}

          {/* Export Summary */}
          <div className="bg-gray-50 p-3 rounded">
            <div className="text-sm text-gray-600">
              <div>Records to export: <span className="font-medium">{getFilteredCount()}</span></div>
              <div>Format: <span className="font-medium">{selectedFormat.toUpperCase()}</span></div>
              {selectedFormat === 'csv' && (
                <div>Fields: <span className="font-medium">{selectedFields.length}</span></div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleExport}
              disabled={isExporting || getFilteredCount() === 0 || (selectedFormat === 'csv' && selectedFields.length === 0)}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-md hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isExporting ? 'Exporting...' : 'Export'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}