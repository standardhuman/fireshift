'use client';

import { useState, useEffect } from 'react';
import { DashboardMetrics } from '@/types/analytics';
import { 
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import Link from 'next/link';

export default function ReportsPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchMetrics();
  }, []);

  const fetchMetrics = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/analytics/dashboard');
      if (!response.ok) throw new Error('Failed to fetch metrics');
      
      const data = await response.json();
      setMetrics(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading analytics...</p>
        </div>
      </div>
    );
  }

  if (error || !metrics) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-600">Error loading analytics: {error}</p>
          <button
            onClick={fetchMetrics}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  // Prepare data for charts
  const satisfactionData = [
    { name: 'Satisfied', value: metrics.overall_satisfaction.satisfied_leads, color: '#10B981' },
    { name: 'Neutral', value: metrics.overall_satisfaction.total_leads - metrics.overall_satisfaction.satisfied_leads - metrics.overall_satisfaction.unsatisfied_leads, color: '#F59E0B' },
    { name: 'Unsatisfied', value: metrics.overall_satisfaction.unsatisfied_leads, color: '#EF4444' }
  ];

  const coverageData = [
    { name: 'Fully Covered', value: metrics.coverage_overview.fully_covered, color: '#10B981' },
    { name: 'Partially Covered', value: metrics.coverage_overview.partially_covered, color: '#F59E0B' },
    { name: 'Uncovered', value: metrics.coverage_overview.uncovered, color: '#EF4444' }
  ];

  const participationData = [
    { name: 'Active', value: metrics.participation.active_leads },
    { name: 'Inactive', value: metrics.participation.total_leads - metrics.participation.active_leads }
  ];

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-8">Analytics Dashboard</h1>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Average Satisfaction</h3>
          <p className="text-2xl font-bold mt-2">{metrics.overall_satisfaction.average_score.toFixed(2)}</p>
          <p className="text-sm text-gray-600 mt-1">points per lead</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Coverage Rate</h3>
          <p className="text-2xl font-bold mt-2">{metrics.coverage_overview.coverage_percentage.toFixed(1)}%</p>
          <p className="text-sm text-gray-600 mt-1">of all positions filled</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Participation Rate</h3>
          <p className="text-2xl font-bold mt-2">{metrics.participation.participation_rate.toFixed(1)}%</p>
          <p className="text-sm text-gray-600 mt-1">leads submitted preferences</p>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Avg Shifts/Lead</h3>
          <p className="text-2xl font-bold mt-2">{metrics.participation.average_shifts_per_lead.toFixed(1)}</p>
          <p className="text-sm text-gray-600 mt-1">shifts assigned</p>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Satisfaction Distribution */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Lead Satisfaction Distribution</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={satisfactionData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={80}
                fill="#8884d8"
                dataKey="value"
              >
                {satisfactionData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
        </div>

        {/* Coverage Status */}
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="text-xl font-semibold mb-4">Shift Coverage Status</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={coverageData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#8884d8">
                {coverageData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Detailed Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4">Satisfaction Breakdown</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Satisfied Leads</span>
              <span className="font-medium text-green-600">{metrics.overall_satisfaction.satisfied_leads}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Unsatisfied Leads</span>
              <span className="font-medium text-red-600">{metrics.overall_satisfaction.unsatisfied_leads}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Neutral</span>
              <span className="font-medium text-yellow-600">
                {metrics.overall_satisfaction.total_leads - metrics.overall_satisfaction.satisfied_leads - metrics.overall_satisfaction.unsatisfied_leads}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4">Coverage Details</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Total Shifts</span>
              <span className="font-medium">{metrics.coverage_overview.total_shifts}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Fully Covered</span>
              <span className="font-medium text-green-600">{metrics.coverage_overview.fully_covered}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Partially Covered</span>
              <span className="font-medium text-yellow-600">{metrics.coverage_overview.partially_covered}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Uncovered</span>
              <span className="font-medium text-red-600">{metrics.coverage_overview.uncovered}</span>
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-lg shadow">
          <h3 className="text-lg font-semibold mb-4">Preference Submission</h3>
          <div className="space-y-3">
            <div className="flex justify-between">
              <span className="text-gray-600">Submission Rate</span>
              <span className="font-medium">{metrics.preference_submission.submission_rate.toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Total Submitted</span>
              <span className="font-medium">{metrics.preference_submission.submitted}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-600">Total Possible</span>
              <span className="font-medium">{metrics.preference_submission.total_possible}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Navigation Links */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/reports/leads"
          className="bg-blue-600 text-white p-4 rounded-lg text-center hover:bg-blue-700 transition"
        >
          <h3 className="font-semibold">Individual Reports</h3>
          <p className="text-sm mt-1">View per-lead analytics</p>
        </Link>

        <Link
          href="/reports/coverage"
          className="bg-green-600 text-white p-4 rounded-lg text-center hover:bg-green-700 transition"
        >
          <h3 className="font-semibold">Coverage Reports</h3>
          <p className="text-sm mt-1">Analyze shift coverage</p>
        </Link>

        <Link
          href="/reports/preferences"
          className="bg-purple-600 text-white p-4 rounded-lg text-center hover:bg-purple-700 transition"
        >
          <h3 className="font-semibold">Preference Analytics</h3>
          <p className="text-sm mt-1">Preference patterns</p>
        </Link>

        <Link
          href="/reports/export"
          className="bg-gray-600 text-white p-4 rounded-lg text-center hover:bg-gray-700 transition"
        >
          <h3 className="font-semibold">Export Reports</h3>
          <p className="text-sm mt-1">Download analytics</p>
        </Link>
      </div>
    </div>
  );
}