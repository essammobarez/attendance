import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../utils/api';
import {
  Clock,
  Calendar,
  Search,
  Filter,
  Download,
  ChevronLeft,
  ChevronRight,
  CheckCircle,
  XCircle,
  AlertCircle,
  MapPin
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

export default function Attendance() {
  const [attendances, setAttendances] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });

  useEffect(() => {
    fetchDepartments();
  }, []);

  useEffect(() => {
    fetchAttendances();
  }, [selectedDate, departmentFilter, statusFilter, pagination.page]);

  const fetchDepartments = async () => {
    try {
      const response = await api.get('/departments');
      setDepartments(response.data.data);
    } catch (error) {
      console.error('Failed to fetch departments:', error);
    }
  };

  const fetchAttendances = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.page,
        limit: 20,
        date: selectedDate,
        ...(departmentFilter && { departmentId: departmentFilter }),
        ...(statusFilter && { status: statusFilter })
      });
      
      const response = await api.get(`/attendance/all?${params}`);
      setAttendances(response.data.data);
      setPagination(prev => ({
        ...prev,
        totalPages: response.data.pagination?.totalPages || 1
      }));
    } catch (error) {
      console.error('Failed to fetch attendances:', error);
    } finally {
      setLoading(false);
    }
  };

  const changeDate = (days) => {
    const date = new Date(selectedDate);
    date.setDate(date.getDate() + days);
    setSelectedDate(date.toISOString().split('T')[0]);
  };

  const filteredAttendances = attendances.filter(a => {
    if (!search) return true;
    const searchLower = search.toLowerCase();
    return (
      a.employee?.firstName?.toLowerCase().includes(searchLower) ||
      a.employee?.lastName?.toLowerCase().includes(searchLower) ||
      a.employee?.employeeCode?.toLowerCase().includes(searchLower)
    );
  });

  // Stats for selected date
  const stats = {
    total: attendances.length,
    present: attendances.filter(a => a.status === 'PRESENT').length,
    late: attendances.filter(a => a.status === 'LATE').length,
    absent: attendances.filter(a => a.status === 'ABSENT').length,
    onLeave: attendances.filter(a => a.status === 'ON_LEAVE').length
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Attendance Records</h1>
          <p className="text-slate-400 mt-1">View and manage all employee attendance</p>
        </div>
        <button className="btn-secondary">
          <Download className="w-5 h-5" />
          Export Report
        </button>
      </div>

      {/* Date Navigation & Stats */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        {/* Date Picker */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="lg:col-span-2 card p-4"
        >
          <div className="flex items-center justify-between">
            <button
              onClick={() => changeDate(-1)}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700/50"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-3">
              <Calendar className="w-5 h-5 text-primary-400" />
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="bg-transparent text-lg font-semibold text-white focus:outline-none cursor-pointer"
              />
            </div>
            <button
              onClick={() => changeDate(1)}
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700/50"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
          <p className="text-center text-sm text-slate-500 mt-2">
            {new Date(selectedDate).toLocaleDateString('en-US', { 
              weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' 
            })}
          </p>
        </motion.div>

        {/* Stats */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-4 flex items-center gap-4"
        >
          <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
            <CheckCircle className="w-5 h-5 text-emerald-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">{stats.present}</p>
            <p className="text-xs text-slate-400">Present</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card p-4 flex items-center gap-4"
        >
          <div className="w-10 h-10 rounded-lg bg-amber-500/20 flex items-center justify-center">
            <AlertCircle className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">{stats.late}</p>
            <p className="text-xs text-slate-400">Late</p>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card p-4 flex items-center gap-4"
        >
          <div className="w-10 h-10 rounded-lg bg-rose-500/20 flex items-center justify-center">
            <XCircle className="w-5 h-5 text-rose-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">{stats.absent}</p>
            <p className="text-xs text-slate-400">Absent</p>
          </div>
        </motion.div>
      </div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4 }}
        className="card p-4"
      >
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-500" />
            <input
              type="text"
              placeholder="Search by name or ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="input pl-12"
            />
          </div>
          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="input w-full lg:w-48"
          >
            <option value="">All Departments</option>
            {departments.map((dept) => (
              <option key={dept.id} value={dept.id}>{dept.name}</option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input w-full lg:w-40"
          >
            <option value="">All Status</option>
            <option value="PRESENT">Present</option>
            <option value="LATE">Late</option>
            <option value="ABSENT">Absent</option>
            <option value="ON_LEAVE">On Leave</option>
          </select>
        </div>
      </motion.div>

      {/* Attendance Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="card"
      >
        <div className="table-container">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="w-10 h-10 border-4 border-primary-500/30 rounded-full animate-spin border-t-primary-500" />
            </div>
          ) : filteredAttendances.length > 0 ? (
            <table className="table">
              <thead>
                <tr>
                  <th>Employee</th>
                  <th>Department</th>
                  <th>Check In</th>
                  <th>Check Out</th>
                  <th>Work Hours</th>
                  <th>Location</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {filteredAttendances.map((record) => (
                  <tr key={record.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500 to-cyan-500
                                      flex items-center justify-center text-white text-sm font-semibold">
                          {record.employee?.firstName?.[0]}{record.employee?.lastName?.[0]}
                        </div>
                        <div>
                          <p className="font-medium text-slate-200">
                            {record.employee?.firstName} {record.employee?.lastName}
                          </p>
                          <p className="text-xs text-slate-500 font-mono">
                            {record.employee?.employeeCode}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="text-slate-300">
                      {record.employee?.department?.name}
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
                    <td>
                      {(record.checkInLat || record.checkOutLat) ? (
                        <span className="badge badge-info">
                          <MapPin className="w-3 h-3 mr-1" />
                          Recorded
                        </span>
                      ) : (
                        <span className="text-slate-500 text-sm">-</span>
                      )}
                    </td>
                    <td>
                      <span className={statusColors[record.status]}>
                        {record.status.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="text-center py-12">
              <Clock className="w-12 h-12 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400">No attendance records for this date</p>
            </div>
          )}
        </div>
      </motion.div>

      {/* Pagination */}
      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2">
          {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((page) => (
            <button
              key={page}
              onClick={() => setPagination(prev => ({ ...prev, page }))}
              className={`w-10 h-10 rounded-lg font-medium transition-colors ${
                pagination.page === page
                  ? 'bg-primary-500 text-white'
                  : 'text-slate-400 hover:bg-slate-700/50'
              }`}
            >
              {page}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

