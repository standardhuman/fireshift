'use client';

import { useState } from 'react';
import Link from 'next/link';
import { format } from 'date-fns';

type ExportType = 'dashboard' | 'leads' | 'coverage' | 'preferences';
type ExportFormat = 'csv' | 'pdf' | 'json';

export default function ExportReportsPage() {
  const [exportType, setExportType] = useState<ExportType>('dashboard');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('csv');
  const [dateRange, setDateRange] = useState({
    start: format(new Date(new Date().setDate(new Date().getDate() - 30)), 'yyyy-MM-dd'),
    end: format(new Date(), 'yyyy-MM-dd')
  });
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleExport = async () => {
    setIsExporting(true);
    setExportStatus('idle');

    try {
      const params = new URLSearchParams({
        format: exportFormat,
        start_date: dateRange.start,
        end_date: dateRange.end
      });

      const response = await fetch(`/api/analytics/export/${exportType}?${params}`);
      
      if (!response.ok) {
        throw new Error('Export failed');
      }

      // Get the filename from the response headers or create a default one
      const contentDisposition = response.headers.get('content-disposition');
      const filename = contentDisposition
        ? contentDisposition.split('filename=')[1].replace(/"/g, '')
        : `${exportType}-report-${format(new Date(), 'yyyy-MM-dd')}.${exportFormat}`;

      // Download the file
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);

      setExportStatus('success');
    } catch (error) {
      console.error('Export error:', error);
      setExportStatus('error');
    } finally {
      setIsExporting(false);
    }
  };

  const exportDescriptions = {
    dashboard: 'Overall metrics including satisfaction scores, coverage rates, and participation statistics',
    leads: 'Individual lead satisfaction scores, shift assignments, and performance rankings',
    coverage: 'Shift coverage analysis, hard-to-fill shifts, and position utilization',
    preferences: 'Preference patterns, conflict analysis, and submission statistics'
  };

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Export Reports</h1>
        <Link
          href="/reports"
          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
        >
          Back to Dashboard
        </Link>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        {/* Report Type Selection */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-3">Select Report Type</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Object.entries(exportDescriptions).map(([type, description]) => (
              <label
                key={type}
                className={`relative flex cursor-pointer rounded-lg border p-4 shadow-sm focus:outline-none ${
                  exportType === type
                    ? 'border-blue-600 ring-2 ring-blue-600'
                    : 'border-gray-300'
                }`}
              >
                <input
                  type="radio"
                  name="export-type"
                  value={type}
                  checked={exportType === type}
                  onChange={(e) => setExportType(e.target.value as ExportType)}
                  className="sr-only"
                />
                <div className="flex flex-col">
                  <span className="block text-sm font-medium text-gray-900 capitalize">
                    {type} Report
                  </span>
                  <span className="mt-1 text-sm text-gray-500">
                    {description}
                  </span>
                </div>
              </label>
            ))}
          </div>
        </div>

        {/* Export Format */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-3">Export Format</h2>
          <div className="flex space-x-4">
            <label className="flex items-center">
              <input
                type="radio"
                name="format"
                value="csv"
                checked={exportFormat === 'csv'}
                onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
                className="mr-2"
              />
              <span>CSV</span>
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                name="format"
                value="pdf"
                checked={exportFormat === 'pdf'}
                onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
                className="mr-2"
              />
              <span>PDF</span>
            </label>
            <label className="flex items-center">
              <input
                type="radio"
                name="format"
                value="json"
                checked={exportFormat === 'json'}
                onChange={(e) => setExportFormat(e.target.value as ExportFormat)}
                className="mr-2"
              />
              <span>JSON</span>
            </label>
          </div>
        </div>

        {/* Date Range */}
        <div className="mb-6">
          <h2 className="text-lg font-semibold mb-3">Date Range</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Start Date
              </label>
              <input
                type="date"
                value={dateRange.start}
                onChange={(e) => setDateRange({ ...dateRange, start: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                End Date
              </label>
              <input
                type="date"
                value={dateRange.end}
                onChange={(e) => setDateRange({ ...dateRange, end: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        {/* Export Button */}
        <div className="flex items-center justify-between">
          <button
            onClick={handleExport}
            disabled={isExporting}
            className={`px-6 py-3 rounded-md font-medium transition ${
              isExporting
                ? 'bg-gray-400 text-gray-200 cursor-not-allowed'
                : 'bg-blue-600 text-white hover:bg-blue-700'
            }`}
          >
            {isExporting ? (
              <span className="flex items-center">
                <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
                Exporting...
              </span>
            ) : (
              `Export ${exportType.charAt(0).toUpperCase() + exportType.slice(1)} Report`
            )}
          </button>

          {/* Status Messages */}
          {exportStatus === 'success' && (
            <div className="flex items-center text-green-600">
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              Export successful!
            </div>
          )}
          {exportStatus === 'error' && (
            <div className="flex items-center text-red-600">
              <svg className="w-5 h-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
              Export failed. Please try again.
            </div>
          )}
        </div>
      </div>

      {/* Export Preview */}
      <div className="mt-8 bg-gray-50 rounded-lg p-6">
        <h3 className="text-lg font-semibold mb-3">Export Preview</h3>
        <div className="space-y-2 text-sm">
          <p><strong>Report Type:</strong> {exportType.charAt(0).toUpperCase() + exportType.slice(1)} Report</p>
          <p><strong>Format:</strong> {exportFormat.toUpperCase()}</p>
          <p><strong>Date Range:</strong> {format(new Date(dateRange.start), 'MMM d, yyyy')} to {format(new Date(dateRange.end), 'MMM d, yyyy')}</p>
          <p className="text-gray-600 mt-3">
            The exported file will contain all relevant data for the selected report type within the specified date range.
            {exportFormat === 'csv' && ' CSV format is ideal for further analysis in spreadsheet applications.'}
            {exportFormat === 'pdf' && ' PDF format provides a formatted report suitable for printing and sharing.'}
            {exportFormat === 'json' && ' JSON format is perfect for programmatic processing and integration.'}
          </p>
        </div>
      </div>
    </div>
  );
}