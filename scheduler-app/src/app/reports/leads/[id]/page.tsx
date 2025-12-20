'use client';

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { LeadAnalytics } from '@/types/analytics';
import Link from 'next/link';
import {
  BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from 'recharts';

export default function LeadDetailPage() {
  const params = useParams();
  const leadId = params.id as string;
  const [analytics, setAnalytics] = useState<LeadAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (leadId) {
      fetchLeadAnalytics();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [leadId]);

  const fetchLeadAnalytics = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/analytics/leads/${leadId}`);
      if (!response.ok) throw new Error('Failed to fetch lead analytics');
      
      const data = await response.json();
      setAnalytics(data);
    } catch (error) {
      console.error('Error fetching lead analytics:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading lead details...</p>
        </div>
      </div>
    );
  }

  if (!analytics) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600">Lead not found</p>
          <Link
            href="/reports/leads"
            className="mt-4 inline-block px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Back to Leads Report
          </Link>
        </div>
      </div>
    );
  }

  const { lead, shift_history, comparative_rank, percentile } = analytics;

  // Prepare data for preference breakdown chart
  const preferenceData = [
    { name: 'Preferred', value: lead.preferred_assigned, color: '#10B981' },
    { name: 'Neutral', value: lead.neutral_assigned, color: '#F59E0B' },
    { name: 'Not Preferred', value: lead.not_preferred_assigned, color: '#EF4444' }
  ].filter(item => item.value > 0);

  // Prepare data for satisfaction impact chart
  const impactData = shift_history.map((shift, index) => ({
    shift: `Shift ${index + 1}`,
    impact: shift.satisfaction_impact,
    type: shift.shift_type,
    preference: shift.preference_level
  }));

  const getSatisfactionColor = (score: number) => {
    if (score > 0) return 'text-green-600';
    if (score < 0) return 'text-red-600';
    return 'text-yellow-600';
  };

  const getPreferenceColor = (level: string) => {
    switch (level) {
      case 'Preferred': return 'bg-green-100 text-green-800';
      case 'Neutral': return 'bg-yellow-100 text-yellow-800';
      case 'Not Preferred': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">{lead.lead_name}</h1>
          <p className="text-gray-600 mt-1">Lead ID: {lead.lead_id}</p>
        </div>
        <Link
          href="/reports/leads"
          className="px-4 py-2 bg-gray-600 text-white rounded hover:bg-gray-700"
        >
          Back to All Leads
        </Link>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Satisfaction Score</h3>
          <p className={`text-3xl font-bold mt-1 ${getSatisfactionColor(lead.satisfaction_score)}`}>
            {lead.satisfaction_score > 0 ? '+' : ''}{lead.satisfaction_score}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Total Shifts</h3>
          <p className="text-3xl font-bold mt-1">{lead.total_shifts}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Rank</h3>
          <p className="text-3xl font-bold mt-1">#{comparative_rank}</p>
          <p className="text-sm text-gray-600">out of all leads</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Percentile</h3>
          <p className="text-3xl font-bold mt-1">{percentile.toFixed(0)}%</p>
          <p className="text-sm text-gray-600">satisfaction level</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Preference Distribution */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Shift Assignment Breakdown</h2>
          {preferenceData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={preferenceData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, value }) => `${name}: ${value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {preferenceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center">No shifts assigned yet</p>
          )}
        </div>

        {/* Satisfaction Impact Over Time */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Satisfaction Impact by Shift</h2>
          {impactData.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={impactData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="shift" />
                <YAxis />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload[0]) {
                      const data = payload[0].payload;
                      return (
                        <div className="bg-white p-2 border rounded shadow-sm">
                          <p className="text-sm font-medium">{data.type}</p>
                          <p className="text-sm">Preference: {data.preference}</p>
                          <p className="text-sm">Impact: {data.impact > 0 ? '+' : ''}{data.impact}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="impact" fill="#8884d8">
                  {impactData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.impact > 0 ? '#10B981' : entry.impact < 0 ? '#EF4444' : '#F59E0B'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center">No shift history available</p>
          )}
        </div>
      </div>

      {/* Shift History Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 border-b">
          <h2 className="text-xl font-semibold">Shift Assignment History</h2>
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
                  Preference
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Satisfaction Impact
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {shift_history.map((shift) => (
                <tr key={shift.shift_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {new Date(shift.start_time).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {shift.shift_type}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <span className={`px-2 py-1 text-xs font-medium rounded ${getPreferenceColor(shift.preference_level)}`}>
                      {shift.preference_level}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <span className={`font-medium ${getSatisfactionColor(shift.satisfaction_impact)}`}>
                      {shift.satisfaction_impact > 0 ? '+' : ''}{shift.satisfaction_impact}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Performance Summary */}
      <div className="mt-8 bg-blue-50 border-l-4 border-blue-400 p-4">
        <div className="flex">
          <div className="ml-3">
            <p className="text-sm text-blue-700">
              <strong>Performance Summary:</strong> This lead ranks in the top {(100 - percentile).toFixed(0)}% 
              for satisfaction among all leads. With {lead.preferred_assigned} preferred shifts assigned out 
              of {lead.total_shifts} total shifts, their satisfaction score of {lead.satisfaction_score} 
              indicates {lead.satisfaction_score > 0 ? 'positive' : lead.satisfaction_score < 0 ? 'negative' : 'neutral'} overall 
              experience with the current schedule.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}