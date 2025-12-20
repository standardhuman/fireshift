'use client';

import { useState, useEffect } from 'react';
import { PreferenceAnalytics } from '@/types/analytics';
import Link from 'next/link';
import {
  BarChart, Bar, ScatterChart, Scatter, XAxis, YAxis,
  CartesianGrid, Tooltip, ResponsiveContainer, Cell
} from 'recharts';

export default function PreferenceReportPage() {
  const [preferenceData, setPreferenceData] = useState<PreferenceAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'overview' | 'conflicts' | 'patterns'>('overview');

  useEffect(() => {
    fetchPreferenceData();
  }, []);

  const fetchPreferenceData = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/analytics/preferences');
      if (!response.ok) throw new Error('Failed to fetch preference data');
      
      const data = await response.json();
      setPreferenceData(data);
    } catch (error) {
      console.error('Error fetching preference data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading preference analytics...</p>
        </div>
      </div>
    );
  }

  if (!preferenceData) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600">Failed to load preference data</p>
          <button
            onClick={fetchPreferenceData}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const { most_preferred, least_preferred, conflict_analysis, submission_patterns } = preferenceData;

  // Prepare data for preference distribution chart (available for future use)
  const _preferenceDistribution = submission_patterns.map(pattern => ({
    lead: pattern.lead_name,
    preferred: pattern.preference_distribution.preferred,
    neutral: pattern.preference_distribution.neutral,
    not_preferred: pattern.preference_distribution.not_preferred,
    not_available: pattern.preference_distribution.not_available
  }));

  // Prepare conflict data for scatter plot
  const conflictData = conflict_analysis.map(conflict => ({
    x: conflict.available_positions,
    y: conflict.preferred_count,
    ratio: conflict.conflict_ratio,
    details: conflict.shift_details
  }));

  // Color function available for future use
  const _getPreferenceColor = (score: number) => {
    if (score > 10) return '#10B981';
    if (score > 0) return '#F59E0B';
    if (score > -10) return '#F97316';
    return '#EF4444';
  };

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Preference Analytics</h1>
        <Link
          href="/reports"
          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
        >
          Back to Dashboard
        </Link>
      </div>

      {/* Tab Navigation */}
      <div className="flex space-x-1 mb-6 bg-gray-100 p-1 rounded-lg w-fit">
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-4 py-2 rounded-md font-medium transition ${
            activeTab === 'overview'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Overview
        </button>
        <button
          onClick={() => setActiveTab('conflicts')}
          className={`px-4 py-2 rounded-md font-medium transition ${
            activeTab === 'conflicts'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Conflicts
        </button>
        <button
          onClick={() => setActiveTab('patterns')}
          className={`px-4 py-2 rounded-md font-medium transition ${
            activeTab === 'patterns'
              ? 'bg-white text-blue-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          Submission Patterns
        </button>
      </div>

      {activeTab === 'overview' && (
        <>
          {/* Most and Least Preferred Shifts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
            {/* Most Preferred */}
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 bg-green-50 border-b">
                <h2 className="text-xl font-semibold text-green-800">Most Preferred Shifts</h2>
              </div>
              <div className="p-6">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={most_preferred.slice(0, 5)} layout="horizontal">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis 
                      dataKey="shift_type" 
                      type="category" 
                      width={80}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload[0]) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-white p-3 border rounded shadow-sm">
                              <p className="font-medium">{data.shift_type}</p>
                              <p className="text-sm">{new Date(data.start_time).toLocaleString()}</p>
                              <p className="text-sm text-green-600">Preferred: {data.preferred_count}</p>
                              <p className="text-sm">Score: {data.preference_score}</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="preference_score" fill="#10B981" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Least Preferred */}
            <div className="bg-white rounded-lg shadow">
              <div className="px-6 py-4 bg-red-50 border-b">
                <h2 className="text-xl font-semibold text-red-800">Least Preferred Shifts</h2>
              </div>
              <div className="p-6">
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={least_preferred.slice(0, 5)} layout="horizontal">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" />
                    <YAxis 
                      dataKey="shift_type" 
                      type="category" 
                      width={80}
                      tick={{ fontSize: 12 }}
                    />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload[0]) {
                          const data = payload[0].payload;
                          return (
                            <div className="bg-white p-3 border rounded shadow-sm">
                              <p className="font-medium">{data.shift_type}</p>
                              <p className="text-sm">{new Date(data.start_time).toLocaleString()}</p>
                              <p className="text-sm text-red-600">Not Available: {data.not_available_count}</p>
                              <p className="text-sm">Score: {data.preference_score}</p>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="preference_score" fill="#EF4444" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* Preference Details Table */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 bg-gray-50 border-b">
              <h2 className="text-xl font-semibold">All Shifts Preference Summary</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Shift
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Preferred
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Neutral
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Not Preferred
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Not Available
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Score
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {[...most_preferred, ...least_preferred].slice(0, 10).map((shift) => (
                    <tr key={shift.shift_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm">
                        <div>
                          <div className="font-medium text-gray-900">{shift.shift_type}</div>
                          <div className="text-gray-500">{new Date(shift.start_time).toLocaleString()}</div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className="px-2 py-1 text-xs font-medium bg-green-100 text-green-800 rounded">
                          {shift.preferred_count}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className="px-2 py-1 text-xs font-medium bg-yellow-100 text-yellow-800 rounded">
                          {shift.neutral_count}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className="px-2 py-1 text-xs font-medium bg-orange-100 text-orange-800 rounded">
                          {shift.not_preferred_count}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className="px-2 py-1 text-xs font-medium bg-red-100 text-red-800 rounded">
                          {shift.not_available_count}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className={`font-bold ${shift.preference_score > 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {shift.preference_score}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'conflicts' && (
        <>
          {/* Conflict Visualization */}
          <div className="bg-white p-6 rounded-lg shadow mb-8">
            <h2 className="text-xl font-semibold mb-4">Preference Conflicts (Demand vs Availability)</h2>
            <ResponsiveContainer width="100%" height={400}>
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis 
                  dataKey="x" 
                  name="Available Positions" 
                  label={{ value: 'Available Positions', position: 'insideBottom', offset: -5 }}
                />
                <YAxis 
                  dataKey="y" 
                  name="Preferred Count"
                  label={{ value: 'Number of Leads Preferring', angle: -90, position: 'insideLeft' }}
                />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload[0]) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-white p-3 border rounded shadow-sm">
                          <p className="font-medium">{data.details}</p>
                          <p className="text-sm">Available: {data.x} positions</p>
                          <p className="text-sm">Preferred by: {data.y} leads</p>
                          <p className="text-sm font-medium text-red-600">
                            Conflict Ratio: {data.ratio.toFixed(2)}x
                          </p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Scatter 
                  name="Shifts" 
                  data={conflictData} 
                  fill="#8884d8"
                >
                  {conflictData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.ratio > 2 ? '#EF4444' : entry.ratio > 1.5 ? '#F59E0B' : '#10B981'} 
                    />
                  ))}
                </Scatter>
              </ScatterChart>
            </ResponsiveContainer>
            <p className="text-sm text-gray-600 mt-4">
              Points above the diagonal line indicate shifts with more preference than available positions.
              Red points show high conflict (2x+ oversubscribed).
            </p>
          </div>

          {/* Conflict Table */}
          <div className="bg-white rounded-lg shadow">
            <div className="px-6 py-4 bg-gray-50 border-b">
              <h2 className="text-xl font-semibold">High Conflict Shifts</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Shift Details
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Preferred By
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Available
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Conflict Ratio
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Excess Demand
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {conflict_analysis.map((conflict) => (
                    <tr key={conflict.shift_id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {conflict.shift_details}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className="text-lg font-bold text-blue-600">
                          {conflict.preferred_count}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className="text-lg font-bold">
                          {conflict.available_positions}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className={`px-3 py-1 text-sm font-medium rounded-full ${
                          conflict.conflict_ratio > 2 ? 'bg-red-100 text-red-800' :
                          conflict.conflict_ratio > 1.5 ? 'bg-yellow-100 text-yellow-800' :
                          'bg-green-100 text-green-800'
                        }`}>
                          {conflict.conflict_ratio.toFixed(2)}x
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-center">
                        <span className="text-red-600 font-medium">
                          +{conflict.preferred_count - conflict.available_positions}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {activeTab === 'patterns' && (
        <>
          {/* Submission Patterns */}
          <div className="bg-white rounded-lg shadow mb-8">
            <div className="px-6 py-4 bg-gray-50 border-b">
              <h2 className="text-xl font-semibold">Lead Preference Submission Patterns</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="min-w-full">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Lead Name
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Submission Time
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Preference Distribution
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Total Preferences
                    </th>
                    <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Pattern
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {submission_patterns.map((pattern) => {
                    const total = pattern.preference_distribution.preferred + 
                                 pattern.preference_distribution.neutral + 
                                 pattern.preference_distribution.not_preferred + 
                                 pattern.preference_distribution.not_available;
                    
                    const preferredRatio = total > 0 ? (pattern.preference_distribution.preferred / total) * 100 : 0;
                    const notAvailableRatio = total > 0 ? (pattern.preference_distribution.not_available / total) * 100 : 0;
                    
                    let patternType = 'Balanced';
                    if (preferredRatio > 50) patternType = 'Selective';
                    else if (notAvailableRatio > 30) patternType = 'Limited Availability';
                    else if (pattern.preference_distribution.neutral > total * 0.5) patternType = 'Flexible';
                    
                    return (
                      <tr key={pattern.lead_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {pattern.lead_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-500">
                          {pattern.submission_time 
                            ? new Date(pattern.submission_time).toLocaleString()
                            : 'Not submitted'
                          }
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex justify-center space-x-1">
                            <div className="flex items-center">
                              <div className="w-16 bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-green-500 h-2 rounded-l-full"
                                  style={{ width: `${preferredRatio}%` }}
                                />
                              </div>
                              <span className="ml-1 text-xs text-gray-600">
                                {pattern.preference_distribution.preferred}
                              </span>
                            </div>
                            <div className="flex items-center">
                              <div className="w-16 bg-gray-200 rounded-full h-2">
                                <div 
                                  className="bg-yellow-500 h-2 rounded-l-full"
                                  style={{ width: `${total > 0 ? (pattern.preference_distribution.neutral / total) * 100 : 0}%` }}
                                />
                              </div>
                              <span className="ml-1 text-xs text-gray-600">
                                {pattern.preference_distribution.neutral}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center text-sm">
                          {total}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-center">
                          <span className={`px-2 py-1 text-xs font-medium rounded ${
                            patternType === 'Selective' ? 'bg-blue-100 text-blue-800' :
                            patternType === 'Flexible' ? 'bg-green-100 text-green-800' :
                            patternType === 'Limited Availability' ? 'bg-red-100 text-red-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {patternType}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pattern Summary */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-lg shadow">
              <h3 className="text-sm font-medium text-gray-500">Average Preferences per Lead</h3>
              <p className="text-2xl font-bold mt-1">
                {submission_patterns.length > 0 
                  ? (submission_patterns.reduce((sum, p) => {
                      const total = p.preference_distribution.preferred + 
                                   p.preference_distribution.neutral + 
                                   p.preference_distribution.not_preferred + 
                                   p.preference_distribution.not_available;
                      return sum + total;
                    }, 0) / submission_patterns.length).toFixed(1)
                  : '0'
                }
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow">
              <h3 className="text-sm font-medium text-gray-500">Leads with Submissions</h3>
              <p className="text-2xl font-bold mt-1">
                {submission_patterns.filter(p => p.submission_time).length}
                <span className="text-sm text-gray-600 ml-1">
                  / {submission_patterns.length}
                </span>
              </p>
            </div>
            <div className="bg-white p-4 rounded-lg shadow">
              <h3 className="text-sm font-medium text-gray-500">Most Common Pattern</h3>
              <p className="text-lg font-bold mt-1">Balanced</p>
            </div>
          </div>
        </>
      )}
    </div>
  );
}