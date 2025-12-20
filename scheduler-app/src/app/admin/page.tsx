'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Users, Calendar, Settings, Shield, Plus, Search,
  Edit2, Trash2, Activity, Clock, AlertCircle
} from 'lucide-react';
import toast from 'react-hot-toast';

interface ShiftLead {
  id: string;
  name: string;
  email: string;
  status: 'active' | 'inactive';
  shiftsAssigned: number;
  lastActive: string;
}

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState('leads');
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);

  // Mock data
  const shiftLeads: ShiftLead[] = [
    { id: '1', name: 'John Smith', email: 'john@example.com', status: 'active', shiftsAssigned: 12, lastActive: '2 hours ago' },
    { id: '2', name: 'Jane Doe', email: 'jane@example.com', status: 'active', shiftsAssigned: 15, lastActive: '1 hour ago' },
    { id: '3', name: 'Bob Johnson', email: 'bob@example.com', status: 'inactive', shiftsAssigned: 0, lastActive: '2 days ago' },
    { id: '4', name: 'Alice Williams', email: 'alice@example.com', status: 'active', shiftsAssigned: 18, lastActive: '30 min ago' },
  ];

  const systemSettings = [
    { label: 'Auto-scheduling', enabled: true, description: 'Automatically generate schedules based on preferences' },
    { label: 'Email notifications', enabled: true, description: 'Send email updates for schedule changes' },
    { label: 'Preference deadline', value: '7 days', description: 'Time before schedule period to submit preferences' },
    { label: 'Min leads per shift', value: '2', description: 'Minimum number of leads required per shift' },
  ];

  const filteredLeads = shiftLeads.filter(lead => 
    lead.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    lead.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDeleteLead = (_id: string) => {
    // TODO: Implement actual delete functionality
    toast.success('Shift lead removed successfully');
  };

  const tabs = [
    { id: 'leads', label: 'Shift Leads', icon: <Users className="w-4 h-4" /> },
    { id: 'shifts', label: 'Shift Management', icon: <Calendar className="w-4 h-4" /> },
    { id: 'settings', label: 'System Settings', icon: <Settings className="w-4 h-4" /> },
    { id: 'security', label: 'Security', icon: <Shield className="w-4 h-4" /> },
  ];

  return (
    <div className="container mx-auto px-6 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 gradient-text">Admin Dashboard</h1>
          <p className="text-gray-600">Manage shift leads, schedules, and system settings</p>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {[
            { icon: <Users />, label: 'Total Leads', value: '48', change: '+2 this week', color: 'from-blue-500 to-blue-600' },
            { icon: <Activity />, label: 'Active Leads', value: '45', change: '93.8%', color: 'from-green-500 to-green-600' },
            { icon: <Clock />, label: 'Upcoming Shifts', value: '124', change: 'Next 7 days', color: 'from-purple-500 to-purple-600' },
            { icon: <AlertCircle />, label: 'Uncovered Shifts', value: '3', change: 'Needs attention', color: 'from-red-500 to-red-600' },
          ].map((stat, index) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="card-glass"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-600 text-sm">{stat.label}</p>
                  <p className="text-3xl font-bold mt-1">{stat.value}</p>
                  <p className="text-sm text-gray-500 mt-1">{stat.change}</p>
                </div>
                <div className={`p-3 rounded-lg bg-gradient-to-br ${stat.color} text-white`}>
                  {stat.icon}
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex space-x-1 mb-6 border-b border-gray-200">
          {tabs.map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center px-4 py-3 font-medium transition-all ${
                activeTab === tab.id
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-800'
              }`}
            >
              {tab.icon}
              <span className="ml-2">{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Content */}
        {activeTab === 'leads' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
          >
            {/* Search and Add */}
            <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
              <div className="relative w-full md:w-96">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search shift leads..."
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <button
                onClick={() => setShowAddModal(true)}
                className="btn btn-primary flex items-center"
              >
                <Plus className="w-5 h-5 mr-2" />
                Add Shift Lead
              </button>
            </div>

            {/* Leads Table */}
            <div className="overflow-hidden rounded-xl shadow-xl">
              <table className="table-modern w-full">
                <thead>
                  <tr>
                    <th className="text-left">Name</th>
                    <th className="text-left">Email</th>
                    <th className="text-center">Status</th>
                    <th className="text-center">Shifts</th>
                    <th className="text-left">Last Active</th>
                    <th className="text-center">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLeads.map((lead, index) => (
                    <motion.tr
                      key={lead.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.3, delay: index * 0.05 }}
                      className="group hover:bg-gray-50"
                    >
                      <td className="font-medium">{lead.name}</td>
                      <td className="text-gray-600">{lead.email}</td>
                      <td className="text-center">
                        <span className={`badge ${
                          lead.status === 'active' ? 'badge-success' : 'badge-danger'
                        }`}>
                          {lead.status}
                        </span>
                      </td>
                      <td className="text-center font-medium">{lead.shiftsAssigned}</td>
                      <td className="text-gray-600">{lead.lastActive}</td>
                      <td className="text-center">
                        <div className="flex items-center justify-center space-x-2">
                          <button className="p-2 hover:bg-gray-200 rounded-lg transition-colors">
                            <Edit2 className="w-4 h-4 text-gray-600" />
                          </button>
                          <button 
                            onClick={() => handleDeleteLead(lead.id)}
                            className="p-2 hover:bg-red-100 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4 text-red-600" />
                          </button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'settings' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="space-y-6"
          >
            {systemSettings.map((setting, index) => (
              <motion.div
                key={setting.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
                className="card-glass"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold text-lg">{setting.label}</h3>
                    <p className="text-gray-600 text-sm mt-1">{setting.description}</p>
                  </div>
                  {'enabled' in setting ? (
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input type="checkbox" defaultChecked={setting.enabled} className="sr-only peer" />
                      <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                    </label>
                  ) : (
                    <div className="flex items-center">
                      <input
                        type="text"
                        defaultValue={setting.value}
                        className="w-20 px-3 py-1 border border-gray-300 rounded-lg text-center"
                      />
                    </div>
                  )}
                </div>
              </motion.div>
            ))}
            
            <button className="btn btn-primary">
              Save Settings
            </button>
          </motion.div>
        )}

        {activeTab === 'shifts' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="text-center py-12"
          >
            <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">Shift Management</h3>
            <p className="text-gray-500">Configure shift types, requirements, and scheduling rules</p>
            <button className="btn btn-primary mt-4">
              Configure Shifts
            </button>
          </motion.div>
        )}

        {activeTab === 'security' && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="text-center py-12"
          >
            <Shield className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h3 className="text-xl font-semibold text-gray-700 mb-2">Security Settings</h3>
            <p className="text-gray-500">Manage access controls, permissions, and security policies</p>
            <button className="btn btn-primary mt-4">
              Configure Security
            </button>
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}