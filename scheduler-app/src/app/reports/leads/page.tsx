'use client';

import { useState, useEffect } from 'react';
import { LeadSatisfactionScore } from '@/types/scheduling';
import Link from 'next/link';

export default function LeadsReportPage() {
  const [leads, setLeads] = useState<LeadSatisfactionScore[]>([]);
  const [loading, setLoading] = useState(true);
  const [sortBy, setSortBy] = useState<'score' | 'name' | 'shifts'>('score');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetchLeadScores();
  }, []);

  const fetchLeadScores = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/analytics/leads');
      if (!response.ok) throw new Error('Failed to fetch lead scores');
      
      const data = await response.json();
      setLeads(data);
    } catch (error) {
      console.error('Error fetching lead scores:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSort = (field: 'score' | 'name' | 'shifts') => {
    if (sortBy === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortBy(field);
      setSortOrder(field === 'score' ? 'desc' : 'asc');
    }
  };

  const sortedLeads = [...leads].sort((a, b) => {
    let comparison = 0;
    
    switch (sortBy) {
      case 'score':
        comparison = a.satisfaction_score - b.satisfaction_score;
        break;
      case 'name':
        comparison = a.lead_name.localeCompare(b.lead_name);
        break;
      case 'shifts':
        comparison = a.total_shifts - b.total_shifts;
        break;
    }
    
    return sortOrder === 'asc' ? comparison : -comparison;
  });

  const filteredLeads = sortedLeads.filter(lead =>
    lead.lead_name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getSatisfactionColor = (score: number) => {
    if (score > 0) return 'text-green-600';
    if (score < 0) return 'text-red-600';
    return 'text-yellow-600';
  };

  // getSatisfactionBgColor available for future use
  const _getSatisfactionBgColor = (score: number) => {
    if (score > 0) return 'bg-green-100';
    if (score < 0) return 'bg-red-100';
    return 'bg-yellow-100';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading lead reports...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-6">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold">Individual Lead Reports</h1>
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
          <h3 className="text-sm font-medium text-gray-500">Total Leads</h3>
          <p className="text-2xl font-bold mt-1">{leads.length}</p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Satisfied Leads</h3>
          <p className="text-2xl font-bold mt-1 text-green-600">
            {leads.filter(l => l.satisfaction_score > 0).length}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Unsatisfied Leads</h3>
          <p className="text-2xl font-bold mt-1 text-red-600">
            {leads.filter(l => l.satisfaction_score < 0).length}
          </p>
        </div>
        <div className="bg-white p-4 rounded-lg shadow">
          <h3 className="text-sm font-medium text-gray-500">Average Score</h3>
          <p className="text-2xl font-bold mt-1">
            {leads.length > 0 
              ? (leads.reduce((sum, l) => sum + l.satisfaction_score, 0) / leads.length).toFixed(2)
              : '0'
            }
          </p>
        </div>
      </div>

      {/* Search and Filter */}
      <div className="mb-6">
        <input
          type="text"
          placeholder="Search by lead name..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full md:w-96 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* Leads Table */}
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Rank
                </th>
                <th 
                  onClick={() => handleSort('name')}
                  className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  Lead Name {sortBy === 'name' && (sortOrder === 'asc' ? '↑' : '↓')}
                </th>
                <th 
                  onClick={() => handleSort('shifts')}
                  className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  Total Shifts {sortBy === 'shifts' && (sortOrder === 'asc' ? '↑' : '↓')}
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Shift Breakdown
                </th>
                <th 
                  onClick={() => handleSort('score')}
                  className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100"
                >
                  Satisfaction Score {sortBy === 'score' && (sortOrder === 'asc' ? '↑' : '↓')}
                </th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Satisfaction %
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredLeads.map((lead, index) => (
                <tr key={lead.lead_id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                    #{index + 1}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-gray-900">{lead.lead_name}</div>
                    <div className="text-sm text-gray-500">ID: {lead.lead_id.slice(0, 8)}...</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center text-sm text-gray-900">
                    {lead.total_shifts}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="flex justify-center space-x-2 text-xs">
                      <span className="px-2 py-1 bg-green-100 text-green-800 rounded">
                        P: {lead.preferred_assigned}
                      </span>
                      <span className="px-2 py-1 bg-yellow-100 text-yellow-800 rounded">
                        N: {lead.neutral_assigned}
                      </span>
                      <span className="px-2 py-1 bg-red-100 text-red-800 rounded">
                        NP: {lead.not_preferred_assigned}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <span className={`text-lg font-bold ${getSatisfactionColor(lead.satisfaction_score)}`}>
                      {lead.satisfaction_score > 0 ? '+' : ''}{lead.satisfaction_score}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="flex items-center justify-center">
                      <div className="w-24 bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full ${lead.satisfaction_percentage > 66 ? 'bg-green-500' : lead.satisfaction_percentage > 33 ? 'bg-yellow-500' : 'bg-red-500'}`}
                          style={{ width: `${lead.satisfaction_percentage}%` }}
                        />
                      </div>
                      <span className="ml-2 text-sm text-gray-600">
                        {lead.satisfaction_percentage.toFixed(0)}%
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                    <Link
                      href={`/reports/leads/${lead.lead_id}`}
                      className="text-blue-600 hover:text-blue-900"
                    >
                      View Details
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Legend */}
      <div className="mt-6 bg-gray-50 p-4 rounded-lg">
        <h3 className="text-sm font-medium text-gray-700 mb-2">Legend:</h3>
        <div className="flex flex-wrap gap-4 text-sm">
          <span>P: Preferred shifts assigned</span>
          <span>N: Neutral shifts assigned</span>
          <span>NP: Not Preferred shifts assigned</span>
        </div>
      </div>
    </div>
  );
}