'use client';

import { useState, useEffect } from 'react';
import { CoverageAnalytics } from '@/types/analytics';
import { ShiftCoverageStats } from '@/types/scheduling';
import Link from 'next/link';
import { 
  BarChart, Bar, LineChart, Line, XAxis, YAxis, 
  CartesianGrid, Tooltip, Legend, ResponsiveContainer, Cell
} from 'recharts';

export default function CoverageReportPage() {
  const [coverageData, setCoverageData] = useState<CoverageAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedShiftType, setSelectedShiftType] = useState<string>('all');

  useEffect(() => {
    fetchCoverageData();
  }, []);

  const fetchCoverageData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/analytics/coverage');
      if (!response.ok) throw new Error('Failed to fetch coverage data');
      
      const data = await response.json();
      setCoverageData(data);
    } catch (error) {
      console.error('Error fetching coverage data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading coverage reports...</p>
        </div>
      </div>
    );
  }

  if (!coverageData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600">Failed to load coverage data</p>
          <button
            onClick={fetchCoverageData}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { by_shift_type, by_time_of_day, hard_to_fill, over_requested } = coverageData;

  // Calculate overall statistics
  const totalPositions = by_shift_type.reduce((sum, type) => sum + type.total_positions, 0);
  const filledPositions = by_shift_type.reduce((sum, type) => sum + type.filled_positions, 0);
  const overallCoverage = totalPositions > 0 ? (filledPositions / totalPositions) * 100 : 0;

  // Filter data by selected shift type
  const filteredHardToFill = selectedShiftType === 'all' 
    ? hard_to_fill 
    : hard_to_fill.filter(shift => shift.shift_type === selectedShiftType);

  const getCoverageColor = (percentage: number) => {
    if (percentage === 100) return '#10B981';
    if (percentage >= 75) return '#F59E0B';
    if (percentage >= 50) return '#F97316';
    return '#EF4444';
  };

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Coverage Reports</h1>
        <Link
          href="/reports"
          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
        >
          Back to Dashboard
        </Link>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Overall Coverage</h3>
          <p className="text-2xl font-bold mt-1">{overallCoverage.toFixed(1)}%</p>
          <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
            <div 
              className="h-2 rounded-full transition-all duration-300"
              style={{ 
                width: `${overallCoverage}%`,
                backgroundColor: getCoverageColor(overallCoverage)
              }}
            />
          </div>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Total Positions</h3>
          <p className="text-2xl font-bold mt-1">{totalPositions}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Filled Positions</h3>
          <p className="text-2xl font-bold mt-1 text-green-600">{filledPositions}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Open Positions</h3>
          <p className="text-2xl font-bold mt-1 text-red-600">{totalPositions - filledPositions}</p>
        </div>
      </div>

      {/* Coverage by Shift Type */}
      <div className="bg-white p-6 rounded-lg shadow mb-8">
        <h2 className="text-xl font-semibold mb-4">Coverage by Shift Type</h2>
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={by_shift_type}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="shift_type" />
            <YAxis />
            <Tooltip 
              content={({ active, payload }) => {
                if (active && payload && payload[0]) {
                  const data = payload[0].payload;
                  return (
                    <div className="bg-white p-3 border rounded shadow-sm">
                      <p className="font-medium">{data.shift_type}</p>
                      <p className="text-sm">Total: {data.total_positions}</p>
                      <p className="text-sm">Filled: {data.filled_positions}</p>
                      <p className="text-sm">Coverage: {data.coverage_percentage.toFixed(1)}%</p>
                    </div>
                  );
                }
                return null;
              }}
            />
            <Legend />
            <Bar dataKey="total_positions" fill="#E5E7EB" name="Total Positions" />
            <Bar dataKey="filled_positions" fill="#10B981" name="Filled Positions" />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Coverage by Time of Day */}
      <div className="bg-white p-6 rounded-lg shadow mb-8">
        <h2 className="text-xl font-semibold mb-4">Average Coverage by Time of Day</h2>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={by_time_of_day}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis 
              dataKey="hour" 
              tickFormatter={(hour) => `${hour}:00`}
            />
            <YAxis />
            <Tooltip 
              labelFormatter={(hour) => `${hour}:00`}
              formatter={(value: any) => `${value.toFixed(1)}%`}
            />
            <Line 
              type="monotone" 
              dataKey="average_coverage" 
              stroke="#3B82F6" 
              strokeWidth={2}
              name="Coverage %"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Hard to Fill Shifts */}
      <div className="bg-white rounded-lg shadow mb-8">
        <div className="px-6 py-4 bg-gray-50 border-b flex justify-between items-center">
          <h2 className="text-xl font-semibold">Hard to Fill Shifts</h2>
          <select
            value={selectedShiftType}
            onChange={(e) => setSelectedShiftType(e.target.value)}
            className="px-3 py-1 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">All Shift Types</option>
            <option value="Grave">Grave</option>
            <option value="Morning">Morning</option>
            <option value="Noon">Noon</option>
            <option value="Swing">Swing</option>
          </select>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date/Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Shift Type
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Positions
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Coverage
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredHardToFill.length > 0 ? (
                filteredHardToFill.map((shift) => (
                  <tr key={shift.shift_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {new Date(shift.start_time).toLocaleString()}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {shift.shift_type}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                      <span className="text-gray-900">{shift.filled_positions}</span>
                      <span className="text-gray-500"> / {shift.required_positions}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <div className="flex items-center justify-center">
                        <div className="w-20 bg-gray-200 rounded-full h-2">
                          <div 
                            className="h-2 rounded-full"
                            style={{ 
                              width: `${shift.coverage_percentage}%`,
                              backgroundColor: getCoverageColor(shift.coverage_percentage)
                            }}
                          />
                        </div>
                        <span className="ml-2 text-sm text-gray-600">
                          {shift.coverage_percentage.toFixed(0)}%
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      <span className={`px-2 py-1 text-xs font-medium rounded ${
                        shift.coverage_percentage === 0 ? 'bg-red-100 text-red-800' :
                        shift.coverage_percentage < 100 ? 'bg-yellow-100 text-yellow-800' :
                        'bg-green-100 text-green-800'
                      }`}>
                        {shift.coverage_percentage === 0 ? 'Empty' :
                         shift.coverage_percentage < 100 ? 'Partial' :
                         'Full'}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-gray-500">
                    No hard-to-fill shifts found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Over-Requested Shifts */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 bg-gray-50 border-b">
          <h2 className="text-xl font-semibold">Most Requested Shifts</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date/Time
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Shift Type
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Preferences
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Preference Score
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {over_requested.slice(0, 5).map((shift) => (
                <tr key={shift.shift_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(shift.start_time).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {shift.shift_type}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="flex justify-center space-x-2 text-xs">
                      <span className="px-2 py-1 bg-green-100 text-green-800 rounded">
                        P: {shift.preferred_count}
                      </span>
                      <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded">
                        N: {shift.neutral_count}
                      </span>
                      <span className="px-2 py-1 bg-red-100 text-red-800 rounded">
                        NP: {shift.not_preferred_count}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <span className="text-lg font-bold text-blue-600">
                      {shift.preference_score}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}