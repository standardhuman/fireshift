'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { BarChart3, TrendingUp, Users, Calendar, Download, PieChart, Activity } from 'lucide-react';
import toast from 'react-hot-toast';

export default function ReportsPage() {
  const [timeRange, setTimeRange] = useState('month');
  const [loading, setLoading] = useState(false);

  // Mock data for charts
  const satisfactionData = [
    { label: 'Very Satisfied', value: 45, color: 'from-green-500 to-green-600' },
    { label: 'Satisfied', value: 30, color: 'from-blue-500 to-blue-600' },
    { label: 'Neutral', value: 15, color: 'from-yellow-500 to-yellow-600' },
    { label: 'Unsatisfied', value: 10, color: 'from-red-500 to-red-600' },
  ];

  const coverageData = [
    { shift: 'Grave', required: 30, filled: 28, percentage: 93 },
    { shift: 'Morning', required: 40, filled: 38, percentage: 95 },
    { shift: 'Noon', required: 40, filled: 35, percentage: 88 },
    { shift: 'Swing', required: 30, filled: 27, percentage: 90 },
  ];

  // Trend data for future chart implementation
  const _trendData = [
    { month: 'Jan', satisfaction: 85, coverage: 92, participation: 88 },
    { month: 'Feb', satisfaction: 87, coverage: 94, participation: 90 },
    { month: 'Mar', satisfaction: 89, coverage: 91, participation: 92 },
    { month: 'Apr', satisfaction: 88, coverage: 93, participation: 91 },
    { month: 'May', satisfaction: 90, coverage: 95, participation: 93 },
    { month: 'Jun', satisfaction: 92, coverage: 96, participation: 94 },
  ];

  const handleExport = () => {
    setLoading(true);
    setTimeout(() => {
      toast.success('Reports exported successfully!');
      setLoading(false);
    }, 1500);
  };

  return (
    <div className="container mx-auto px-6 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold mb-2 gradient-text">Analytics & Reports</h1>
            <p className="text-gray-600">Comprehensive insights into shift scheduling performance</p>
          </div>
          <div className="flex items-center space-x-3 mt-4 md:mt-0">
            <select
              value={timeRange}
              onChange={(e) => setTimeRange(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="week">Last Week</option>
              <option value="month">Last Month</option>
              <option value="quarter">Last Quarter</option>
              <option value="year">Last Year</option>
            </select>
            <button
              onClick={handleExport}
              disabled={loading}
              className="btn btn-primary flex items-center"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : (
                <>
                  <Download className="w-5 h-5 mr-2" />
                  Export
                </>
              )}
            </button>
          </div>
        </div>

        {/* Key Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {[
            { 
              icon: <Users className="w-6 h-6" />, 
              label: 'Active Shift Leads', 
              value: '48', 
              change: '+5%',
              color: 'from-blue-500 to-blue-600'
            },
            { 
              icon: <TrendingUp className="w-6 h-6" />, 
              label: 'Satisfaction Rate', 
              value: '92%', 
              change: '+3%',
              color: 'from-green-500 to-green-600'
            },
            { 
              icon: <Calendar className="w-6 h-6" />, 
              label: 'Coverage Rate', 
              value: '95%', 
              change: '+2%',
              color: 'from-purple-500 to-purple-600'
            },
            { 
              icon: <Activity className="w-6 h-6" />, 
              label: 'Avg Shifts/Lead', 
              value: '3.2', 
              change: '0%',
              color: 'from-orange-500 to-orange-600'
            },
          ].map((metric, index) => (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="card-glass"
            >
              <div className="flex items-center justify-between mb-4">
                <div className={`p-3 rounded-lg bg-gradient-to-br ${metric.color} text-white`}>
                  {metric.icon}
                </div>
                <span className={`text-sm font-medium ${
                  metric.change.startsWith('+') ? 'text-green-600' : 
                  metric.change.startsWith('-') ? 'text-red-600' : 
                  'text-gray-600'
                }`}>
                  {metric.change}
                </span>
              </div>
              <p className="text-3xl font-bold mb-1">{metric.value}</p>
              <p className="text-gray-600 text-sm">{metric.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Charts Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Satisfaction Distribution */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="card-glass"
          >
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <PieChart className="w-5 h-5 mr-2 text-gray-600" />
              Lead Satisfaction Distribution
            </h3>
            <div className="space-y-4">
              {satisfactionData.map((item, index) => (
                <div key={item.label}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-700">{item.label}</span>
                    <span className="font-medium">{item.value}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
                    <motion.div
                      initial={{ width: 0 }}
                      animate={{ width: `${item.value}%` }}
                      transition={{ duration: 0.8, delay: index * 0.1 }}
                      className={`h-full bg-gradient-to-r ${item.color}`}
                    />
                  </div>
                </div>
              ))}
            </div>
          </motion.div>

          {/* Coverage by Shift Type */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            className="card-glass"
          >
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <BarChart3 className="w-5 h-5 mr-2 text-gray-600" />
              Coverage by Shift Type
            </h3>
            <div className="space-y-4">
              {coverageData.map((shift, index) => (
                <motion.div
                  key={shift.shift}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="p-3 bg-gray-50 rounded-lg"
                >
                  <div className="flex justify-between items-center mb-2">
                    <span className="font-medium text-gray-800">{shift.shift}</span>
                    <span className={`text-sm font-medium ${
                      shift.percentage >= 90 ? 'text-green-600' : 'text-yellow-600'
                    }`}>
                      {shift.percentage}%
                    </span>
                  </div>
                  <div className="flex items-center text-sm text-gray-600">
                    <span>{shift.filled} / {shift.required} positions filled</span>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Performance Trends */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.3 }}
          className="card-glass mb-6"
        >
          <h3 className="text-lg font-semibold mb-4 flex items-center">
            <TrendingUp className="w-5 h-5 mr-2 text-gray-600" />
            Performance Trends
          </h3>
          <div className="h-64 flex items-center justify-center bg-gray-50 rounded-lg">
            <div className="text-center">
              <BarChart3 className="w-16 h-16 text-gray-300 mx-auto mb-3" />
              <p className="text-gray-500">Interactive chart visualization would go here</p>
              <p className="text-sm text-gray-400 mt-1">Showing trends for satisfaction, coverage, and participation</p>
            </div>
          </div>
        </motion.div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              title: 'Individual Reports',
              description: 'View detailed analytics for each shift lead',
              icon: <Users className="w-6 h-6" />,
              color: 'from-blue-500 to-blue-600',
              action: 'View Reports'
            },
            {
              title: 'Coverage Analysis',
              description: 'Deep dive into shift coverage patterns',
              icon: <Calendar className="w-6 h-6" />,
              color: 'from-purple-500 to-purple-600',
              action: 'Analyze Coverage'
            },
            {
              title: 'Generate Report',
              description: 'Create custom reports with specific metrics',
              icon: <BarChart3 className="w-6 h-6" />,
              color: 'from-green-500 to-green-600',
              action: 'Create Report'
            },
          ].map((action, index) => (
            <motion.div
              key={action.title}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="card-glass group cursor-pointer hover:shadow-xl transition-all"
            >
              <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${action.color} text-white flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                {action.icon}
              </div>
              <h4 className="font-semibold text-lg mb-2">{action.title}</h4>
              <p className="text-gray-600 text-sm mb-4">{action.description}</p>
              <button className="text-blue-600 hover:text-blue-700 font-medium text-sm">
                {action.action} →
              </button>
            </motion.div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}