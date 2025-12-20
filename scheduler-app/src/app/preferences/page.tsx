'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, Heart, X, Save, Info } from 'lucide-react';
import toast from 'react-hot-toast';
import { format, addDays, startOfWeek } from 'date-fns';

interface ShiftPreference {
  date: string;
  shiftType: 'GRAVE' | 'MORNING' | 'NOON' | 'SWING' | 'OFF';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
}

export default function PreferencesPage() {
  const [preferences, setPreferences] = useState<ShiftPreference[]>([]);
  const [selectedWeek, setSelectedWeek] = useState(startOfWeek(new Date()));
  const [loading, setLoading] = useState(false);

  const shiftTypes = [
    { type: 'GRAVE', label: 'Grave', icon: '🌙', color: 'from-purple-500 to-purple-600', time: '00:00 - 06:00' },
    { type: 'MORNING', label: 'Morning', icon: '☀️', color: 'from-yellow-500 to-orange-500', time: '06:00 - 12:00' },
    { type: 'NOON', label: 'Noon', icon: '🌤️', color: 'from-blue-500 to-blue-600', time: '12:00 - 18:00' },
    { type: 'SWING', label: 'Swing', icon: '🌅', color: 'from-pink-500 to-rose-500', time: '18:00 - 00:00' },
    { type: 'OFF', label: 'Off', icon: '🏖️', color: 'from-gray-400 to-gray-500', time: 'Day Off' },
  ];

  const priorities = [
    { value: 'HIGH', label: 'Must Have', color: 'text-red-600' },
    { value: 'MEDIUM', label: 'Prefer', color: 'text-yellow-600' },
    { value: 'LOW', label: 'Nice to Have', color: 'text-green-600' },
  ];

  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(selectedWeek, i));

  const handlePreferenceChange = (date: string, shiftType: string, priority: string) => {
    setPreferences(prev => {
      const existing = prev.findIndex(p => p.date === date && p.shiftType === shiftType);
      if (existing >= 0) {
        return prev.filter((_, i) => i !== existing);
      }
      return [...prev.filter(p => p.date !== date || p.shiftType !== shiftType),
              { date, shiftType: shiftType as ShiftPreference['shiftType'], priority: priority as ShiftPreference['priority'] }];
    });
  };

  const getPreference = (date: string, shiftType: string) => {
    return preferences.find(p => p.date === date && p.shiftType === shiftType);
  };

  const handleSubmit = async () => {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      toast.success('Preferences saved successfully!');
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
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-2 gradient-text">Shift Preferences</h1>
          <p className="text-gray-600">Select your preferred shifts for each day. We'll do our best to accommodate your preferences.</p>
        </div>

        {/* Info Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.1 }}
          className="card-glass mb-8 border-l-4 border-blue-500"
        >
          <div className="flex items-start">
            <Info className="w-5 h-5 text-blue-500 mr-3 mt-0.5" />
            <div>
              <h3 className="font-semibold text-gray-800 mb-1">How it works</h3>
              <p className="text-gray-600 text-sm">
                Select your preferred shifts for each day and set their priority. High priority preferences 
                are given more weight in the scheduling algorithm. You can select multiple shifts per day.
              </p>
            </div>
          </div>
        </motion.div>

        {/* Week Selector */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => setSelectedWeek(addDays(selectedWeek, -7))}
            className="btn btn-ghost"
          >
            ← Previous Week
          </button>
          <h2 className="text-xl font-semibold">
            {format(selectedWeek, 'MMM d')} - {format(addDays(selectedWeek, 6), 'MMM d, yyyy')}
          </h2>
          <button
            onClick={() => setSelectedWeek(addDays(selectedWeek, 7))}
            className="btn btn-ghost"
          >
            Next Week →
          </button>
        </div>

        {/* Preference Grid */}
        <div className="grid gap-6 mb-8">
          {weekDays.map((date, dayIndex) => (
            <motion.div
              key={date.toISOString()}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: dayIndex * 0.05 }}
              className="card-glass"
            >
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center">
                  <Calendar className="w-5 h-5 text-gray-400 mr-2" />
                  <h3 className="text-lg font-semibold">
                    {format(date, 'EEEE, MMM d')}
                  </h3>
                </div>
                {preferences.filter(p => p.date === date.toISOString().split('T')[0]).length > 0 && (
                  <span className="badge badge-primary">
                    {preferences.filter(p => p.date === date.toISOString().split('T')[0]).length} selected
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                {shiftTypes.map((shift) => {
                  const dateStr = date.toISOString().split('T')[0];
                  const preference = getPreference(dateStr, shift.type);
                  const isSelected = !!preference;

                  return (
                    <div key={shift.type} className="relative">
                      <motion.button
                        whileHover={{ scale: 1.02 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => handlePreferenceChange(dateStr, shift.type, 'MEDIUM')}
                        className={`w-full p-4 rounded-lg border-2 transition-all ${
                          isSelected 
                            ? 'border-blue-500 bg-blue-50' 
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className={`text-2xl mb-1`}>{shift.icon}</div>
                        <div className="font-medium text-gray-800">{shift.label}</div>
                        <div className="text-xs text-gray-500">{shift.time}</div>
                      </motion.button>

                      <AnimatePresence>
                        {isSelected && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.8 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.8 }}
                            className="absolute -top-2 -right-2 z-10"
                          >
                            <select
                              value={preference.priority}
                              onChange={(e) => {
                                e.stopPropagation();
                                handlePreferenceChange(dateStr, shift.type, e.target.value);
                              }}
                              className={`text-xs px-2 py-1 rounded-full border-2 border-white shadow-lg ${
                                preference.priority === 'HIGH' ? 'bg-red-500 text-white' :
                                preference.priority === 'MEDIUM' ? 'bg-yellow-500 text-white' :
                                'bg-green-500 text-white'
                              }`}
                            >
                              {priorities.map(p => (
                                <option key={p.value} value={p.value}>{p.label}</option>
                              ))}
                            </select>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          ))}
        </div>

        {/* Summary */}
        {preferences.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-glass mb-8"
          >
            <h3 className="text-lg font-semibold mb-4 flex items-center">
              <Heart className="w-5 h-5 text-red-500 mr-2" />
              Your Preferences Summary
            </h3>
            <div className="space-y-2">
              {preferences.map((pref, index) => {
                const shift = shiftTypes.find(s => s.type === pref.shiftType);
                const priority = priorities.find(p => p.value === pref.priority);
                return (
                  <motion.div
                    key={index}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center justify-between p-3 rounded-lg bg-gray-50"
                  >
                    <div className="flex items-center">
                      <span className="text-lg mr-2">{shift?.icon}</span>
                      <span className="font-medium">
                        {format(new Date(pref.date), 'EEE, MMM d')} - {shift?.label}
                      </span>
                    </div>
                    <div className="flex items-center">
                      <span className={`text-sm font-medium ${priority?.color}`}>
                        {priority?.label}
                      </span>
                      <button
                        onClick={() => handlePreferenceChange(pref.date, pref.shiftType, pref.priority)}
                        className="ml-3 p-1 hover:bg-gray-200 rounded"
                      >
                        <X className="w-4 h-4 text-gray-500" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-end space-x-4">
          <button
            onClick={() => setPreferences([])}
            className="btn btn-ghost"
            disabled={preferences.length === 0}
          >
            Clear All
          </button>
          <button
            onClick={handleSubmit}
            disabled={loading || preferences.length === 0}
            className="btn btn-primary flex items-center"
          >
            {loading ? (
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : (
              <>
                <Save className="w-5 h-5 mr-2" />
                Save Preferences
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}