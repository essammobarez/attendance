import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../utils/api';
import toast from 'react-hot-toast';
import {
  Clock,
  Calendar,
  MapPin,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';

const statusColors = {
  PRESENT: 'badge-success',
  LATE: 'badge-warning',
  ABSENT: 'badge-danger',
  EARLY_LEAVE: 'badge-warning',
  ON_LEAVE: 'badge-info',
  HALF_DAY: 'badge-neutral',
  HOLIDAY: 'badge-info'
};

const statusIcons = {
  PRESENT: CheckCircle,
  LATE: AlertCircle,
  ABSENT: XCircle,
  EARLY_LEAVE: Clock,
  ON_LEAVE: Calendar,
  HALF_DAY: Clock,
  HOLIDAY: Calendar
};

export default function MyAttendance() {
  const [attendances, setAttendances] = useState([]);
  const [todayStatus, setTodayStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkingIn, setCheckingIn] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);
  const [currentMonth, setCurrentMonth] = useState(new Date().getMonth() + 1);
  const [currentYear, setCurrentYear] = useState(new Date().getFullYear());
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    fetchData();
  }, [currentMonth, currentYear]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [statusRes, historyRes, summaryRes] = await Promise.all([
        api.get('/attendance/today'),
        api.get(`/attendance/my-attendance?month=${currentMonth}&year=${currentYear}&limit=31`),
        api.get(`/attendance/summary?month=${currentMonth}&year=${currentYear}`)
      ]);

      setTodayStatus(statusRes.data.data);
      setAttendances(historyRes.data.data);
      setSummary(summaryRes.data.data);
    } catch (error) {
      console.error('Failed to fetch attendance:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    setCheckingIn(true);
    try {
      const position = await new Promise((resolve, reject) => {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(resolve, () => resolve(null));
        } else {
          resolve(null);
        }
      });

      const response = await api.post('/attendance/check-in', {
        latitude: position?.coords?.latitude,
        longitude: position?.coords?.longitude
      });

      setTodayStatus(prev => ({
        ...prev,
        attendance: response.data.data,
        canCheckIn: false,
        canCheckOut: true
      }));
      toast.success(response.data.message);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Check-in failed');
    } finally {
      setCheckingIn(false);
    }
  };

  const handleCheckOut = async () => {
    setCheckingOut(true);
    try {
      const position = await new Promise((resolve, reject) => {
        if (navigator.geolocation) {
          navigator.geolocation.getCurrentPosition(resolve, () => resolve(null));
        } else {
          resolve(null);
        }
      });

      const response = await api.post('/attendance/check-out', {
        latitude: position?.coords?.latitude,
        longitude: position?.coords?.longitude
      });

      setTodayStatus(prev => ({
        ...prev,
        attendance: response.data.data,
        canCheckIn: false,
        canCheckOut: false
      }));
      toast.success(response.data.message);
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Check-out failed');
    } finally {
      setCheckingOut(false);
    }
  };

  const changeMonth = (delta) => {
    let newMonth = currentMonth + delta;
    let newYear = currentYear;
    
    if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    } else if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    }
    
    setCurrentMonth(newMonth);
    setCurrentYear(newYear);
  };

  const monthName = new Date(currentYear, currentMonth - 1).toLocaleDateString('en-US', { 
    month: 'long', 
    year: 'numeric' 
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-display font-bold text-white">My Attendance</h1>
        <p className="text-slate-400 mt-1">Track your daily attendance and work hours</p>
      </div>

      {/* Today's Status Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6 bg-gradient-to-br from-dark-200 to-dark-300"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-sm font-medium text-emerald-400">Today</span>
            </div>
            <h2 className="text-xl font-semibold text-white mb-1">
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'long', 
                day: 'numeric', 
                month: 'long' 
              })}
            </h2>
            
            {todayStatus?.attendance ? (
              <div className="flex flex-wrap items-center gap-4 mt-4">
                <div className="flex items-center gap-2 text-slate-300">
                  <Clock className="w-4 h-4 text-emerald-400" />
                  <span className="text-sm">
                    Check-in: {todayStatus.attendance.checkIn 
                      ? new Date(todayStatus.attendance.checkIn).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                      : '--:--'}
                  </span>
                </div>
                <div className="flex items-center gap-2 text-slate-300">
                  <Clock className="w-4 h-4 text-rose-400" />
                  <span className="text-sm">
                    Check-out: {todayStatus.attendance.checkOut 
                      ? new Date(todayStatus.attendance.checkOut).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                      : '--:--'}
                  </span>
                </div>
                {todayStatus.attendance.workHours && (
                  <div className="flex items-center gap-2 text-slate-300">
                    <Clock className="w-4 h-4 text-primary-400" />
                    <span className="text-sm">
                      Hours: {todayStatus.attendance.workHours.toFixed(2)}h
                    </span>
                  </div>
                )}
                {(todayStatus.attendance.checkInLat || todayStatus.attendance.checkOutLat) && (
                  <div className="flex items-center gap-2 text-slate-300">
                    <MapPin className="w-4 h-4 text-amber-400" />
                    <span className="text-sm">Location recorded</span>
                  </div>
                )}
              </div>
            ) : (
              <p className="text-slate-400 mt-2">No attendance record yet</p>
            )}
          </div>

          <div className="flex gap-3">
            {todayStatus?.canCheckIn && (
              <button 
                onClick={handleCheckIn} 
                disabled={checkingIn}
                className="btn-success py-3 px-8 text-base"
              >
                {checkingIn ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Clock className="w-5 h-5" />
                    Check In
                  </>
                )}
              </button>
            )}
            {todayStatus?.canCheckOut && (
              <button 
                onClick={handleCheckOut}
                disabled={checkingOut}
                className="btn-danger py-3 px-8 text-base"
              >
                {checkingOut ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <>
                    <Clock className="w-5 h-5" />
                    Check Out
                  </>
                )}
              </button>
            )}
            {!todayStatus?.canCheckIn && !todayStatus?.canCheckOut && todayStatus?.attendance && (
              <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400">
                <CheckCircle className="w-5 h-5" />
                <span>Completed for today</span>
              </div>
            )}
          </div>
        </div>
      </motion.div>

      {/* Monthly Summary */}
      {summary && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4"
        >
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-white">{summary.present}</p>
            <p className="text-sm text-slate-400">Present</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-amber-400">{summary.late}</p>
            <p className="text-sm text-slate-400">Late</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-rose-400">{summary.absent}</p>
            <p className="text-sm text-slate-400">Absent</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-violet-400">{summary.onLeave}</p>
            <p className="text-sm text-slate-400">On Leave</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-primary-400">{summary.totalWorkHours?.toFixed(1)}h</p>
            <p className="text-sm text-slate-400">Work Hours</p>
          </div>
          <div className="card p-4 text-center">
            <p className="text-2xl font-bold text-emerald-400">{summary.totalOvertime?.toFixed(1)}h</p>
            <p className="text-sm text-slate-400">Overtime</p>
          </div>
        </motion.div>
      )}

      {/* Attendance History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="card"
      >
        {/* Month Navigation */}
        <div className="p-4 border-b border-slate-700/50 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-white">Attendance History</h3>
          <div className="flex items-center gap-4">
            <button 
              onClick={() => changeMonth(-1)}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700/50"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <span className="text-slate-200 font-medium min-w-[140px] text-center">{monthName}</span>
            <button 
              onClick={() => changeMonth(1)}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700/50"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="table-container">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-8 h-8 border-4 border-primary-500/30 rounded-full animate-spin border-t-primary-500" />
            </div>
          ) : attendances.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Work Hours</th>
                  <th>Overtime</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {attendances.map((record) => {
                  const StatusIcon = statusIcons[record.status] || CheckCircle;
                  return (
                    <tr key={record.id}>
                      <td className="font-medium text-slate-200">
                        {new Date(record.date).toLocaleDateString('en-US', {
                          weekday: 'short',
                          day: 'numeric',
                          month: 'short'
                        })}
                      </td>
                      <td className="text-slate-300">
                        {record.checkIn 
                          ? new Date(record.checkIn).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                          : '--:--'}
                      </td>
                      <td className="text-slate-300">
                        {record.checkOut 
                          ? new Date(record.checkOut).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                          : '--:--'}
                      </td>
                      <td className="text-slate-300">
                        {record.workHours ? `${record.workHours.toFixed(2)}h` : '-'}
                      </td>
                      <td className="text-slate-300">
                        {record.overtime ? `${record.overtime.toFixed(2)}h` : '-'}
                      </td>
                      <td>
                        <span className={`${statusColors[record.status]} inline-flex items-center gap-1.5`}>
                          <StatusIcon className="w-3.5 h-3.5" />
                          {record.status.replace('_', ' ')}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-12">
              <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">No attendance records for this month</p>
            </div>
          )}
        </div>
      </motion.div>
    </div>
  );
}

