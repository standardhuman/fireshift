'use client';

import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import { Calendar, Clock, Users, Filter, ChevronDown } from 'lucide-react';
import toast from 'react-hot-toast';

interface Shift {
  id: string;
  startTime: string;
  endTime: string;
  shiftType: 'GRAVE' | 'MORNING' | 'NOON' | 'SWING';
  positionsRequired: number;
  isActive: boolean;
}

export default function ShiftsPage() {
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');

  useEffect(() => {
    fetchShifts();
  }, []);

  const fetchShifts = async () => {
    try {
      const response = await fetch('/api/shifts');
      if (!response.ok) throw new Error('Failed to fetch shifts');
      const data = await response.json();
      setShifts(data);
    } catch (error) {
      console.error('Error fetching shifts:', error);
      // Use mock data for now
      const mockShifts: Shift[] = Array.from({ length: 20 }, (_, i) => ({
        id: `shift-${i}`,
        startTime: new Date(2025, 7, 17 + Math.floor(i / 4), (i % 4) * 6).toISOString(),
        endTime: new Date(2025, 7, 17 + Math.floor(i / 4), ((i % 4) + 1) * 6).toISOString(),
        shiftType: ['GRAVE', 'MORNING', 'NOON', 'SWING'][i % 4] as any,
        positionsRequired: i % 4 === 0 ? 1 : 2,
        isActive: true,
      }));
      setShifts(mockShifts);
    } finally {
      setLoading(false);
    }
  };

  const getShiftColor = (type: string) => {
    switch (type) {
      case 'GRAVE': return 'from-amber-600 to-amber-700';
      case 'MORNING': return 'from-yellow-500 to-orange-500';
      case 'NOON': return 'from-orange-500 to-red-500';
      case 'SWING': return 'from-red-500 to-red-600';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const getShiftIcon = (type: string) => {
    switch (type) {
      case 'GRAVE': return '🌙';
      case 'MORNING': return '☀️';
      case 'NOON': return '🌤️';
      case 'SWING': return '🌅';
      default: return '📅';
    }
  };

  const filteredShifts = filter === 'all' 
    ? shifts 
    : shifts.filter(shift => shift.shiftType === filter);

  return (
    <div className="container mx-auto px-6 py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 gradient-text">Shift Schedule</h1>
          <p className="text-gray-600">View and manage all available shifts</p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
          {['GRAVE', 'MORNING', 'NOON', 'SWING'].map((type, index) => {
            const count = shifts.filter(s => s.shiftType === type).length;
            return (
              <motion.div
                key={type}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: index * 0.1 }}
                className="card-glass"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-600 text-sm">{type}</p>
                    <p className="text-3xl font-bold mt-1">{count}</p>
                  </div>
                  <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${getShiftColor(type)} flex items-center justify-center text-2xl`}>
                    {getShiftIcon(type)}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap gap-4 mb-6">
          <button
            onClick={() => setFilter('all')}
            className={`btn ${filter === 'all' ? 'btn-primary' : 'btn-ghost'}`}
          >
            All Shifts
          </button>
          {['GRAVE', 'MORNING', 'NOON', 'SWING'].map(type => (
            <button
              key={type}
              onClick={() => setFilter(type)}
              className={`btn ${filter === type ? 'btn-primary' : 'btn-ghost'}`}
            >
              {getShiftIcon(type)} {type}
            </button>
          ))}
        </div>

        {/* Shifts Table */}
        {loading ? (
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 skeleton rounded-lg"></div>
            ))}
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="overflow-hidden rounded-xl shadow-xl"
          >
            <table className="table-modern w-full">
              <thead>
                <tr>
                  <th className="text-left">Date</th>
                  <th className="text-left">Time</th>
                  <th className="text-left">Type</th>
                  <th className="text-center">Positions</th>
                  <th className="text-center">Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredShifts.map((shift, index) => (
                  <motion.tr
                    key={shift.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="group hover:bg-gray-50"
                  >
                    <td className="font-medium">
                      <div className="flex items-center">
                        <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                        {format(new Date(shift.startTime), 'MMM d, yyyy')}
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-2 text-gray-400" />
                        {format(new Date(shift.startTime), 'HH:mm')} - {format(new Date(shift.endTime), 'HH:mm')}
                      </div>
                    </td>
                    <td>
                      <div className="flex items-center">
                        <span className={`px-3 py-1 rounded-full text-white text-sm font-medium bg-gradient-to-r ${getShiftColor(shift.shiftType)}`}>
                          {getShiftIcon(shift.shiftType)} {shift.shiftType}
                        </span>
                      </div>
                    </td>
                    <td className="text-center">
                      <div className="flex items-center justify-center">
                        <Users className="w-4 h-4 mr-1 text-gray-400" />
                        <span className="font-medium">{shift.positionsRequired}</span>
                      </div>
                    </td>
                    <td className="text-center">
                      <span className={`badge ${shift.isActive ? 'badge-success' : 'badge-danger'}`}>
                        {shift.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        )}

        {/* Summary */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-6 text-center text-gray-600"
        >
          Showing {filteredShifts.length} of {shifts.length} shifts
        </motion.div>
      </motion.div>
    </div>
  );
}