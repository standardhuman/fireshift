'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Users, Download, Grid, List, ChevronLeft, ChevronRight } from 'lucide-react';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, getDay, addMonths, subMonths } from 'date-fns';
import toast from 'react-hot-toast';

interface ScheduledShift {
  id: string;
  date: string;
  shiftType: 'GRAVE' | 'MORNING' | 'NOON' | 'SWING';
  assignedLeads: string[];
}

export default function SchedulePage() {
  const [viewMode, setViewMode] = useState<'calendar' | 'list'>('calendar');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [filter, setFilter] = useState('all');

  // Mock scheduled shifts
  const scheduledShifts: ScheduledShift[] = Array.from({ length: 60 }, (_, i) => ({
    id: `scheduled-${i}`,
    date: new Date(2025, new Date().getMonth(), (i % 28) + 1).toISOString().split('T')[0],
    shiftType: ['GRAVE', 'MORNING', 'NOON', 'SWING'][i % 4] as ScheduledShift['shiftType'],
    assignedLeads: [`Lead ${i * 2 + 1}`, `Lead ${i * 2 + 2}`],
  }));

  const monthStart = startOfMonth(currentMonth);
  const monthEnd = endOfMonth(currentMonth);
  const monthDays = eachDayOfInterval({ start: monthStart, end: monthEnd });
  const startDay = getDay(monthStart);

  const getShiftColor = (type: string) => {
    switch (type) {
      case 'GRAVE': return 'from-purple-500 to-purple-600';
      case 'MORNING': return 'from-yellow-500 to-orange-500';
      case 'NOON': return 'from-blue-500 to-blue-600';
      case 'SWING': return 'from-pink-500 to-rose-500';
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

  const getShiftsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    return scheduledShifts.filter(shift => shift.date === dateStr);
  };

  const handleExport = () => {
    toast.success('Schedule exported successfully!');
  };

  const filteredShifts = filter === 'all' 
    ? scheduledShifts 
    : scheduledShifts.filter(shift => shift.shiftType === filter);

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
            <h1 className="text-4xl font-bold mb-2 gradient-text">Schedule View</h1>
            <p className="text-gray-600">View and manage the current shift schedule</p>
          </div>
          <div className="flex items-center space-x-3 mt-4 md:mt-0">
            <button
              onClick={handleExport}
              className="btn btn-ghost flex items-center"
            >
              <Download className="w-5 h-5 mr-2" />
              Export
            </button>
            <div className="flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setViewMode('calendar')}
                className={`px-4 py-2 rounded-md transition-all ${
                  viewMode === 'calendar' ? 'bg-white shadow-sm' : ''
                }`}
              >
                <Grid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`px-4 py-2 rounded-md transition-all ${
                  viewMode === 'list' ? 'bg-white shadow-sm' : ''
                }`}
              >
                <List className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-wrap gap-3 mb-6">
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

        {viewMode === 'calendar' ? (
          /* Calendar View */
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="card-glass"
          >
            {/* Calendar Header */}
            <div className="flex items-center justify-between mb-6">
              <button
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <h2 className="text-2xl font-semibold">
                {format(currentMonth, 'MMMM yyyy')}
              </h2>
              <button
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            {/* Calendar Grid */}
            <div className="grid grid-cols-7 gap-1">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                <div key={day} className="text-center text-sm font-semibold text-gray-600 py-2">
                  {day}
                </div>
              ))}
              
              {/* Empty cells for start of month */}
              {Array.from({ length: startDay }, (_, i) => (
                <div key={`empty-${i}`} className="aspect-square" />
              ))}
              
              {/* Calendar days */}
              {monthDays.map((day, index) => {
                const shifts = getShiftsForDate(day);
                const isToday = format(day, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
                const isSelected = selectedDate && format(day, 'yyyy-MM-dd') === format(selectedDate, 'yyyy-MM-dd');
                
                return (
                  <motion.div
                    key={day.toISOString()}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.3, delay: index * 0.01 }}
                    onClick={() => setSelectedDate(day)}
                    className={`aspect-square border rounded-lg p-2 cursor-pointer transition-all ${
                      isToday ? 'border-blue-500 bg-blue-50' : 
                      isSelected ? 'border-purple-500 bg-purple-50' : 
                      'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="text-sm font-medium text-gray-800 mb-1">
                      {format(day, 'd')}
                    </div>
                    <div className="space-y-1">
                      {shifts.slice(0, 2).map((shift, i) => (
                        <div
                          key={shift.id}
                          className={`text-xs px-1 py-0.5 rounded bg-gradient-to-r ${getShiftColor(shift.shiftType)} text-white`}
                        >
                          {getShiftIcon(shift.shiftType)} {shift.assignedLeads.length}
                        </div>
                      ))}
                      {shifts.length > 2 && (
                        <div className="text-xs text-gray-500">+{shifts.length - 2}</div>
                      )}
                    </div>
                  </motion.div>
                );
              })}
            </div>

            {/* Selected Date Details */}
            {selectedDate && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="mt-6 p-4 bg-gray-50 rounded-lg"
              >
                <h3 className="font-semibold text-lg mb-3">
                  {format(selectedDate, 'EEEE, MMMM d, yyyy')}
                </h3>
                <div className="space-y-2">
                  {getShiftsForDate(selectedDate).map(shift => (
                    <div key={shift.id} className="flex items-center justify-between p-3 bg-white rounded-lg">
                      <div className="flex items-center">
                        <span className="text-xl mr-3">{getShiftIcon(shift.shiftType)}</span>
                        <div>
                          <div className="font-medium">{shift.shiftType} Shift</div>
                          <div className="text-sm text-gray-600">
                            {shift.assignedLeads.join(', ')}
                          </div>
                        </div>
                      </div>
                      <Users className="w-5 h-5 text-gray-400" />
                    </div>
                  ))}
                </div>
              </motion.div>
            )}
          </motion.div>
        ) : (
          /* List View */
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
            className="space-y-4"
          >
            {Object.entries(
              filteredShifts.reduce((acc, shift) => {
                if (!acc[shift.date]) acc[shift.date] = [];
                acc[shift.date].push(shift);
                return acc;
              }, {} as Record<string, ScheduledShift[]>)
            )
              .sort(([a], [b]) => a.localeCompare(b))
              .map(([date, shifts], index) => (
                <motion.div
                  key={date}
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="card-glass"
                >
                  <div className="flex items-center mb-4">
                    <Calendar className="w-5 h-5 text-gray-400 mr-2" />
                    <h3 className="text-lg font-semibold">
                      {format(new Date(date), 'EEEE, MMMM d, yyyy')}
                    </h3>
                  </div>
                  <div className="grid gap-3">
                    {shifts.map(shift => (
                      <div
                        key={shift.id}
                        className="flex items-center justify-between p-4 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex items-center">
                          <div className={`w-12 h-12 rounded-lg bg-gradient-to-br ${getShiftColor(shift.shiftType)} flex items-center justify-center text-2xl mr-4`}>
                            {getShiftIcon(shift.shiftType)}
                          </div>
                          <div>
                            <div className="font-medium text-lg">{shift.shiftType} Shift</div>
                            <div className="text-gray-600 flex items-center">
                              <Users className="w-4 h-4 mr-1" />
                              {shift.assignedLeads.join(', ')}
                            </div>
                          </div>
                        </div>
                        <span className="badge badge-success">Scheduled</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              ))}
          </motion.div>
        )}
      </motion.div>
    </div>
  );
}