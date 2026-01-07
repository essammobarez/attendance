import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../utils/api';
import toast from 'react-hot-toast';
import {
  Settings as SettingsIcon,
  Clock,
  Calendar,
  Timer,
  DollarSign,
  Save,
  RefreshCw,
  Building2,
  AlertCircle
} from 'lucide-react';

const InputField = ({ label, icon: Icon, type = 'text', value, onChange, helper, ...props }) => (
  <div>
    <label className="block text-sm font-medium text-slate-300 mb-2">{label}</label>
    <div className="relative">
      {Icon && (
        <Icon className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
      )}
      <input
        type={type}
        value={value}
        onChange={onChange}
        className={`input w-full ${Icon ? 'pl-10' : ''}`}
        {...props}
      />
    </div>
    {helper && <p className="text-xs text-slate-500 mt-1">{helper}</p>}
  </div>
);

const ToggleField = ({ label, description, checked, onChange }) => (
  <div className="flex items-center justify-between p-4 rounded-xl bg-slate-700/30 border border-slate-600/30">
    <div>
      <p className="text-slate-200 font-medium">{label}</p>
      {description && <p className="text-sm text-slate-500">{description}</p>}
    </div>
    <label className="relative inline-flex items-center cursor-pointer">
      <input
        type="checkbox"
        checked={checked}
        onChange={onChange}
        className="sr-only peer"
      />
      <div className="w-11 h-6 bg-slate-600 peer-focus:outline-none rounded-full peer 
                    peer-checked:after:translate-x-full peer-checked:after:border-white 
                    after:content-[''] after:absolute after:top-[2px] after:left-[2px] 
                    after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all 
                    peer-checked:bg-primary-500"></div>
    </label>
  </div>
);

export default function Settings() {
  const [settings, setSettings] = useState({
    companyName: '',
    workStartTime: '09:00',
    workEndTime: '17:00',
    gracePeriod: 15,
    dailyWorkHours: 8,
    weeklyWorkDays: 5,
    weekendDays: '5,6',
    overtimeEnabled: true,
    overtimeRate: 1.5,
    autoAbsentMark: true,
    autoAbsentTime: '12:00'
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const response = await api.get('/settings');
      if (response.data.data) {
        setSettings(response.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch settings:', error);
      toast.error('Failed to load settings');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/settings', settings);
      toast.success('Settings saved successfully');
    } catch (error) {
      console.error('Failed to save settings:', error);
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field, value) => {
    setSettings(prev => ({ ...prev, [field]: value }));
  };

  const weekDays = [
    { value: '0', label: 'Sunday' },
    { value: '1', label: 'Monday' },
    { value: '2', label: 'Tuesday' },
    { value: '3', label: 'Wednesday' },
    { value: '4', label: 'Thursday' },
    { value: '5', label: 'Friday' },
    { value: '6', label: 'Saturday' }
  ];

  const selectedWeekendDays = settings.weekendDays?.split(',') || [];

  const toggleWeekendDay = (day) => {
    const current = selectedWeekendDays;
    const newDays = current.includes(day)
      ? current.filter(d => d !== day)
      : [...current, day];
    handleChange('weekendDays', newDays.sort().join(','));
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary-500/30 rounded-full animate-spin border-t-primary-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-3">
            <SettingsIcon className="w-7 h-7 text-primary-400" />
            System Settings
          </h1>
          <p className="text-slate-400 mt-1">Configure attendance and work time settings</p>
        </div>
        <div className="flex gap-3">
          <button onClick={fetchSettings} className="btn-secondary">
            <RefreshCw className="w-4 h-4" />
            Reset
          </button>
          <button onClick={handleSave} disabled={saving} className="btn-primary">
            {saving ? (
              <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Save className="w-4 h-4" />
            )}
            Save Changes
          </button>
        </div>
      </div>

      {/* Company Info */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6"
      >
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-primary-400" />
          Company Information
        </h2>
        <InputField
          label="Company Name"
          icon={Building2}
          value={settings.companyName}
          onChange={(e) => handleChange('companyName', e.target.value)}
          placeholder="Enter company name"
        />
      </motion.div>

      {/* Work Time Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card p-6"
      >
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Clock className="w-5 h-5 text-emerald-400" />
          Work Time Settings
        </h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <InputField
            label="Work Start Time"
            icon={Clock}
            type="time"
            value={settings.workStartTime}
            onChange={(e) => handleChange('workStartTime', e.target.value)}
            helper="Official start time for work"
          />
          
          <InputField
            label="Work End Time"
            icon={Clock}
            type="time"
            value={settings.workEndTime}
            onChange={(e) => handleChange('workEndTime', e.target.value)}
            helper="Official end time for work"
          />
          
          <InputField
            label="Grace Period (minutes)"
            icon={Timer}
            type="number"
            min="0"
            max="60"
            value={settings.gracePeriod}
            onChange={(e) => handleChange('gracePeriod', parseInt(e.target.value) || 0)}
            helper="Allowed late arrival time before marked as late"
          />
          
          <InputField
            label="Daily Work Hours"
            icon={Clock}
            type="number"
            min="1"
            max="24"
            step="0.5"
            value={settings.dailyWorkHours}
            onChange={(e) => handleChange('dailyWorkHours', parseFloat(e.target.value) || 8)}
            helper="Standard daily work hours"
          />
        </div>
      </motion.div>

      {/* Weekend Days */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card p-6"
      >
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <Calendar className="w-5 h-5 text-violet-400" />
          Work Week Settings
        </h2>
        
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-300 mb-3">Weekend Days (Non-working)</label>
            <div className="flex flex-wrap gap-2">
              {weekDays.map(day => (
                <button
                  key={day.value}
                  onClick={() => toggleWeekendDay(day.value)}
                  className={`px-4 py-2 rounded-lg border transition-all ${
                    selectedWeekendDays.includes(day.value)
                      ? 'bg-violet-500/20 border-violet-500/50 text-violet-400'
                      : 'bg-slate-700/30 border-slate-600/30 text-slate-400 hover:bg-slate-700/50'
                  }`}
                >
                  {day.label}
                </button>
              ))}
            </div>
            <p className="text-xs text-slate-500 mt-2">
              Selected days will not be counted as work days
            </p>
          </div>
          
          <InputField
            label="Weekly Work Days"
            icon={Calendar}
            type="number"
            min="1"
            max="7"
            value={settings.weeklyWorkDays}
            onChange={(e) => handleChange('weeklyWorkDays', parseInt(e.target.value) || 5)}
            helper="Number of work days per week"
          />
        </div>
      </motion.div>

      {/* Overtime Settings */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="card p-6"
      >
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <DollarSign className="w-5 h-5 text-amber-400" />
          Overtime Settings
        </h2>
        
        <div className="space-y-4">
          <ToggleField
            label="Enable Overtime Calculation"
            description="Automatically calculate overtime hours"
            checked={settings.overtimeEnabled}
            onChange={(e) => handleChange('overtimeEnabled', e.target.checked)}
          />
          
          {settings.overtimeEnabled && (
            <InputField
              label="Overtime Rate Multiplier"
              icon={DollarSign}
              type="number"
              min="1"
              max="3"
              step="0.1"
              value={settings.overtimeRate}
              onChange={(e) => handleChange('overtimeRate', parseFloat(e.target.value) || 1.5)}
              helper="e.g., 1.5 means 150% of normal rate"
            />
          )}
        </div>
      </motion.div>

      {/* Absent Marking */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="card p-6"
      >
        <h2 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-rose-400" />
          Absence Settings
        </h2>
        
        <div className="space-y-4">
          <ToggleField
            label="Auto-mark Absent"
            description="Automatically mark employees as absent if not checked in"
            checked={settings.autoAbsentMark}
            onChange={(e) => handleChange('autoAbsentMark', e.target.checked)}
          />
          
          {settings.autoAbsentMark && (
            <InputField
              label="Auto Absent Time"
              icon={Clock}
              type="time"
              value={settings.autoAbsentTime}
              onChange={(e) => handleChange('autoAbsentTime', e.target.value)}
              helper="Time to mark employees as absent if not checked in"
            />
          )}
        </div>
      </motion.div>

      {/* Summary Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="card p-6 bg-gradient-to-br from-primary-500/10 to-cyan-500/10 border-primary-500/20"
      >
        <h3 className="text-lg font-semibold text-white mb-4">Current Configuration Summary</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 rounded-lg bg-slate-800/50">
            <p className="text-2xl font-bold text-primary-400">{settings.workStartTime}</p>
            <p className="text-xs text-slate-500">Start Time</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-slate-800/50">
            <p className="text-2xl font-bold text-cyan-400">{settings.workEndTime}</p>
            <p className="text-xs text-slate-500">End Time</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-slate-800/50">
            <p className="text-2xl font-bold text-emerald-400">{settings.gracePeriod}m</p>
            <p className="text-xs text-slate-500">Grace Period</p>
          </div>
          <div className="text-center p-3 rounded-lg bg-slate-800/50">
            <p className="text-2xl font-bold text-amber-400">{settings.dailyWorkHours}h</p>
            <p className="text-xs text-slate-500">Daily Hours</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}

