import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../utils/api';
import toast from 'react-hot-toast';
import {
  Clock,
  UserCheck,
  UserX,
  Search,
  RefreshCw,
  LogIn,
  LogOut,
  Calendar,
  Building2,
  CheckCircle2,
  XCircle,
  Timer,
  Ban,
  MoreVertical,
  ChevronLeft,
  ChevronRight,
  CalendarDays
} from 'lucide-react';

const statusColors = {
  PRESENT: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  LATE: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  ABSENT: 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  EARLY_LEAVE: 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  NOT_CHECKED: 'bg-slate-500/20 text-slate-400 border-slate-500/30'
};

export default function CheckInOut() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedDept, setSelectedDept] = useState('');
  const [processingId, setProcessingId] = useState(null);
  const [currentTime, setCurrentTime] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // Check if selected date is today
  const isToday = selectedDate === new Date().toISOString().split('T')[0];

  // Update current time every second
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    fetchData();
  }, [selectedDate]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [empRes, deptRes, attendanceRes] = await Promise.all([
        api.get('/employees?limit=100'),
        api.get('/departments'),
        api.get(`/attendance/date-all?date=${selectedDate}`)
      ]);
      
      // Merge employee data with date's attendance
      const dateAttendance = attendanceRes.data.data || [];
      const employeesWithAttendance = empRes.data.data.map(emp => {
        const attendance = dateAttendance.find(a => a.employeeId === emp.id);
        return {
          ...emp,
          todayAttendance: attendance || null
        };
      });
      
      setEmployees(employeesWithAttendance);
      setDepartments(deptRes.data.data);
    } catch (error) {
      toast.error('Failed to load data');
    } finally {
      setLoading(false);
    }
  };

  // Navigate to previous/next day
  const goToPreviousDay = () => {
    const date = new Date(selectedDate);
    date.setDate(date.getDate() - 1);
    setSelectedDate(date.toISOString().split('T')[0]);
  };

  const goToNextDay = () => {
    const date = new Date(selectedDate);
    date.setDate(date.getDate() + 1);
    // Don't allow future dates
    if (date <= new Date()) {
      setSelectedDate(date.toISOString().split('T')[0]);
    }
  };

  const goToToday = () => {
    setSelectedDate(new Date().toISOString().split('T')[0]);
  };

  const handleCheckIn = async (employeeId) => {
    setProcessingId(employeeId);
    try {
      await api.post(`/attendance/admin-checkin/${employeeId}`, { date: selectedDate });
      toast.success('Check-in recorded successfully');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to check in');
    } finally {
      setProcessingId(null);
    }
  };

  const handleCheckOut = async (employeeId) => {
    setProcessingId(employeeId);
    try {
      await api.post(`/attendance/admin-checkout/${employeeId}`, { date: selectedDate });
      toast.success('Check-out recorded successfully');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to check out');
    } finally {
      setProcessingId(null);
    }
  };

  const handleMarkAbsent = async (employeeId) => {
    setProcessingId(employeeId);
    try {
      await api.post(`/attendance/admin-absent/${employeeId}`, { date: selectedDate });
      toast.success('Marked as absent');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to mark absent');
    } finally {
      setProcessingId(null);
    }
  };

  // Filter employees
  const filteredEmployees = employees.filter(emp => {
    const matchesSearch = 
      emp.firstName.toLowerCase().includes(search.toLowerCase()) ||
      emp.lastName.toLowerCase().includes(search.toLowerCase()) ||
      emp.employeeCode.toLowerCase().includes(search.toLowerCase());
    const matchesDept = !selectedDept || emp.departmentId === selectedDept;
    const isActive = emp.status === 'ACTIVE';
    return matchesSearch && matchesDept && isActive;
  });

  // Stats
  const checkedIn = filteredEmployees.filter(e => e.todayAttendance?.checkIn && e.todayAttendance?.status !== 'ABSENT').length;
  const checkedOut = filteredEmployees.filter(e => e.todayAttendance?.checkOut).length;
  const absent = filteredEmployees.filter(e => e.todayAttendance?.status === 'ABSENT').length;
  const notCheckedIn = filteredEmployees.filter(e => !e.todayAttendance?.checkIn && e.todayAttendance?.status !== 'ABSENT').length;

  const formatTime = (date) => {
    return new Date(date).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true 
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary-500/30 rounded-full animate-spin border-t-primary-500" />
      </div>
    );
  }

  // Format selected date for display
  const formatSelectedDate = () => {
    const date = new Date(selectedDate + 'T00:00:00');
    return date.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Daily Attendance</h1>
          <p className="text-slate-400 mt-1">Record employee check-in and check-out</p>
        </div>
        
        {/* Current Time Display */}
        <div className="card px-6 py-4 flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center">
            <Clock className="w-6 h-6 text-primary-400" />
          </div>
          <div>
            <p className="text-3xl font-bold text-white font-mono">
              {currentTime.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </p>
            <p className="text-sm text-slate-400">
              {currentTime.toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </p>
          </div>
        </div>
      </div>

      {/* Date Selector */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-primary-400" />
            <span className="text-slate-300 font-medium">Recording attendance for:</span>
          </div>
          
          <div className="flex items-center gap-2">
            {/* Previous Day */}
            <button
              onClick={goToPreviousDay}
              className="p-2 rounded-lg bg-slate-700/50 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
              title="Previous day"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            {/* Date Picker */}
            <div className="relative">
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                max={new Date().toISOString().split('T')[0]}
                className="input px-4 py-2 text-center min-w-[180px] cursor-pointer"
              />
            </div>

            {/* Next Day */}
            <button
              onClick={goToNextDay}
              disabled={isToday}
              className="p-2 rounded-lg bg-slate-700/50 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors
                       disabled:opacity-50 disabled:cursor-not-allowed"
              title="Next day"
            >
              <ChevronRight className="w-5 h-5" />
            </button>

            {/* Today Button */}
            {!isToday && (
              <button
                onClick={goToToday}
                className="px-4 py-2 rounded-lg bg-primary-500/20 text-primary-400 hover:bg-primary-500/30 
                         transition-colors flex items-center gap-2 text-sm font-medium"
              >
                <Calendar className="w-4 h-4" />
                Today
              </button>
            )}
          </div>

          {/* Selected Date Display */}
          <div className={`px-4 py-2 rounded-lg ${isToday ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'}`}>
            {isToday ? (
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                Today
              </span>
            ) : (
              <span>{formatSelectedDate()}</span>
            )}
          </div>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Checked In</p>
              <p className="text-3xl font-bold text-emerald-400">{checkedIn}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
              <UserCheck className="w-6 h-6 text-emerald-400" />
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Checked Out</p>
              <p className="text-3xl font-bold text-cyan-400">{checkedOut}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-cyan-500/20 flex items-center justify-center">
              <LogOut className="w-6 h-6 text-cyan-400" />
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Absent</p>
              <p className="text-3xl font-bold text-rose-400">{absent}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-rose-500/20 flex items-center justify-center">
              <Ban className="w-6 h-6 text-rose-400" />
            </div>
          </div>
        </motion.div>

        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card p-5"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-slate-400 text-sm">Pending</p>
              <p className="text-3xl font-bold text-amber-400">{notCheckedIn}</p>
            </div>
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center">
              <Clock className="w-6 h-6 text-amber-400" />
            </div>
          </div>
        </motion.div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name or code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-10 w-full"
            />
          </div>
          <select
            value={selectedDept}
            onChange={(e) => setSelectedDept(e.target.value)}
            className="input w-full sm:w-48"
          >
            <option value="">All Departments</option>
            {departments.map(d => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </select>
          <button onClick={fetchData} className="btn-secondary">
            <RefreshCw className="w-4 h-4" />
            Refresh
          </button>
        </div>
      </div>

      {/* Employee List */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-dark-300/50">
              <tr>
                <th className="text-left p-4 text-slate-400 font-medium">Employee</th>
                <th className="text-left p-4 text-slate-400 font-medium">Department</th>
                <th className="text-center p-4 text-slate-400 font-medium">Check In</th>
                <th className="text-center p-4 text-slate-400 font-medium">Check Out</th>
                <th className="text-center p-4 text-slate-400 font-medium">Status</th>
                <th className="text-center p-4 text-slate-400 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-700/30">
              {filteredEmployees.map((emp, index) => {
                const attendance = emp.todayAttendance;
                const hasCheckedIn = attendance?.checkIn;
                const hasCheckedOut = attendance?.checkOut;
                const isProcessing = processingId === emp.id;

                let status = 'NOT_CHECKED';
                // Check for ABSENT status first (even without checkIn)
                if (attendance?.status === 'ABSENT') {
                  status = 'ABSENT';
                } else if (hasCheckedIn) {
                  status = attendance.status || 'PRESENT';
                }

                return (
                  <motion.tr
                    key={emp.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.02 }}
                    className="hover:bg-slate-700/20 transition-colors"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500 to-cyan-500
                                      flex items-center justify-center text-white text-sm font-semibold">
                          {emp.firstName[0]}{emp.lastName[0]}
                        </div>
                        <div>
                          <p className="font-medium text-slate-200">
                            {emp.firstName} {emp.lastName}
                          </p>
                          <p className="text-xs text-slate-500">{emp.employeeCode}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <span className="text-sm text-slate-300">{emp.department?.name}</span>
                    </td>
                    <td className="p-4 text-center">
                      {hasCheckedIn ? (
                        <div className="flex items-center justify-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          <span className="text-emerald-400 font-mono text-sm">
                            {formatTime(attendance.checkIn)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-500">--:--</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      {hasCheckedOut ? (
                        <div className="flex items-center justify-center gap-2">
                          <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                          <span className="text-cyan-400 font-mono text-sm">
                            {formatTime(attendance.checkOut)}
                          </span>
                        </div>
                      ) : (
                        <span className="text-slate-500">--:--</span>
                      )}
                    </td>
                    <td className="p-4 text-center">
                      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${statusColors[status]}`}>
                        {status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center justify-center gap-2">
                        {/* Not checked in yet - show Check In and Absent buttons */}
                        {!hasCheckedIn && status !== 'ABSENT' ? (
                          <>
                            <button
                              onClick={() => handleCheckIn(emp.id)}
                              disabled={isProcessing}
                              className="px-3 py-2 bg-emerald-500/20 text-emerald-400 rounded-lg
                                       hover:bg-emerald-500/30 transition-colors flex items-center gap-2
                                       disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                            >
                              {isProcessing ? (
                                <div className="w-4 h-4 border-2 border-emerald-400/30 border-t-emerald-400 rounded-full animate-spin" />
                              ) : (
                                <LogIn className="w-4 h-4" />
                              )}
                              Check In
                            </button>
                            <button
                              onClick={() => handleMarkAbsent(emp.id)}
                              disabled={isProcessing}
                              className="px-3 py-2 bg-rose-500/20 text-rose-400 rounded-lg
                                       hover:bg-rose-500/30 transition-colors flex items-center gap-2
                                       disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                              title="Mark as Absent"
                            >
                              <Ban className="w-4 h-4" />
                              Absent
                            </button>
                          </>
                        ) : status === 'ABSENT' ? (
                          /* Already marked absent */
                          <span className="px-4 py-2 text-rose-400 text-sm flex items-center gap-2">
                            <Ban className="w-4 h-4" />
                            Absent
                          </span>
                        ) : !hasCheckedOut ? (
                          /* Checked in but not out */
                          <button
                            onClick={() => handleCheckOut(emp.id)}
                            disabled={isProcessing}
                            className="px-3 py-2 bg-cyan-500/20 text-cyan-400 rounded-lg
                                     hover:bg-cyan-500/30 transition-colors flex items-center gap-2
                                     disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                          >
                            {isProcessing ? (
                              <div className="w-4 h-4 border-2 border-cyan-400/30 border-t-cyan-400 rounded-full animate-spin" />
                            ) : (
                              <LogOut className="w-4 h-4" />
                            )}
                            Check Out
                          </button>
                        ) : (
                          /* Completed */
                          <span className="px-4 py-2 text-slate-500 text-sm flex items-center gap-2">
                            <CheckCircle2 className="w-4 h-4" />
                            Completed
                          </span>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredEmployees.length === 0 && (
          <div className="p-12 text-center">
            <UserX className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">No employees found</p>
          </div>
        )}
      </div>
    </div>
  );
}

