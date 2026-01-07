import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../utils/api';
import toast from 'react-hot-toast';
import {
  Calendar,
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  User,
  Building2,
  CalendarDays,
  FileText
} from 'lucide-react';

const statusColors = {
  PENDING: 'badge-warning',
  APPROVED: 'badge-success',
  REJECTED: 'badge-danger',
  CANCELLED: 'badge-neutral'
};

const leaveTypeColors = {
  ANNUAL: 'from-emerald-500 to-green-600',
  SICK: 'from-rose-500 to-red-600',
  PERSONAL: 'from-violet-500 to-purple-600',
  MATERNITY: 'from-pink-500 to-rose-600',
  PATERNITY: 'from-blue-500 to-indigo-600',
  UNPAID: 'from-slate-500 to-gray-600',
  EMERGENCY: 'from-amber-500 to-orange-600'
};

export default function Leaves() {
  const [leaves, setLeaves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });

  useEffect(() => {
    fetchLeaves();
  }, [statusFilter, typeFilter, pagination.page]);

  const fetchLeaves = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: pagination.page,
        limit: 10,
        ...(statusFilter && { status: statusFilter }),
        ...(typeFilter && { type: typeFilter })
      });
      
      const response = await api.get(`/leaves/all?${params}`);
      setLeaves(response.data.data);
      setPagination(prev => ({
        ...prev,
        totalPages: response.data.pagination.totalPages
      }));
    } catch (error) {
      console.error('Failed to fetch leaves:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await api.put(`/leaves/${id}/status`, { status });
      toast.success(`Leave request ${status.toLowerCase()}`);
      fetchLeaves();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update status');
    }
  };

  const calculateDays = (startDate, endDate) => {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end - start);
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-display font-bold text-white">Leave Requests</h1>
        <p className="text-slate-400 mt-1">Review and manage employee leave requests</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-4 flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-amber-500/20 flex items-center justify-center">
            <Clock className="w-6 h-6 text-amber-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">
              {leaves.filter(l => l.status === 'PENDING').length}
            </p>
            <p className="text-sm text-slate-400">Pending</p>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="card p-4 flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-emerald-500/20 flex items-center justify-center">
            <CheckCircle className="w-6 h-6 text-emerald-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">
              {leaves.filter(l => l.status === 'APPROVED').length}
            </p>
            <p className="text-sm text-slate-400">Approved</p>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="card p-4 flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-rose-500/20 flex items-center justify-center">
            <XCircle className="w-6 h-6 text-rose-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">
              {leaves.filter(l => l.status === 'REJECTED').length}
            </p>
            <p className="text-sm text-slate-400">Rejected</p>
          </div>
        </motion.div>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="card p-4 flex items-center gap-4"
        >
          <div className="w-12 h-12 rounded-xl bg-primary-500/20 flex items-center justify-center">
            <Calendar className="w-6 h-6 text-primary-400" />
          </div>
          <div>
            <p className="text-2xl font-bold text-white">{leaves.length}</p>
            <p className="text-sm text-slate-400">Total</p>
          </div>
        </motion.div>
      </div>

      {/* Filters */}
      <div className="card p-4">
        <div className="flex flex-col sm:flex-row gap-4">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="input w-full sm:w-40"
          >
            <option value="">All Status</option>
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="REJECTED">Rejected</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="input w-full sm:w-40"
          >
            <option value="">All Types</option>
            <option value="ANNUAL">Annual</option>
            <option value="SICK">Sick</option>
            <option value="PERSONAL">Personal</option>
            <option value="MATERNITY">Maternity</option>
            <option value="PATERNITY">Paternity</option>
            <option value="UNPAID">Unpaid</option>
            <option value="EMERGENCY">Emergency</option>
          </select>
        </div>
      </div>

      {/* Leave Requests List */}
      {loading ? (
        <div className="flex items-center justify-center py-12">
          <div className="w-10 h-10 border-4 border-primary-500/30 rounded-full animate-spin border-t-primary-500" />
        </div>
      ) : leaves.length > 0 ? (
        <div className="space-y-4">
          <AnimatePresence>
            {leaves.map((leave, index) => (
              <motion.div
                key={leave.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ delay: index * 0.05 }}
                className="card p-6"
              >
                <div className="flex flex-col lg:flex-row lg:items-center gap-6">
                  {/* Left - Employee Info */}
                  <div className="flex items-center gap-4 flex-1">
                    <div className={`w-14 h-14 rounded-xl bg-gradient-to-br ${leaveTypeColors[leave.type]}
                                  flex items-center justify-center text-white shadow-lg`}>
                      <Calendar className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-white">
                        {leave.employee?.firstName} {leave.employee?.lastName}
                      </h3>
                      <div className="flex items-center gap-3 mt-1">
                        <span className="text-sm text-slate-400">{leave.employee?.position}</span>
                        <span className="text-slate-600">•</span>
                        <span className="text-sm text-slate-500">{leave.employee?.department?.name}</span>
                      </div>
                    </div>
                  </div>

                  {/* Center - Leave Details */}
                  <div className="flex-1">
                    <div className="flex flex-wrap items-center gap-4">
                      <div className="flex items-center gap-2">
                        <CalendarDays className="w-4 h-4 text-slate-500" />
                        <span className="text-sm text-slate-300">
                          {new Date(leave.startDate).toLocaleDateString('en-US', { 
                            day: 'numeric', month: 'short' 
                          })} - {new Date(leave.endDate).toLocaleDateString('en-US', { 
                            day: 'numeric', month: 'short', year: 'numeric' 
                          })}
                        </span>
                        <span className="text-xs text-slate-500">
                          ({calculateDays(leave.startDate, leave.endDate)} days)
                        </span>
                      </div>
                    </div>
                    {leave.reason && (
                      <div className="flex items-start gap-2 mt-2">
                        <FileText className="w-4 h-4 text-slate-500 mt-0.5" />
                        <p className="text-sm text-slate-400 line-clamp-2">{leave.reason}</p>
                      </div>
                    )}
                  </div>

                  {/* Right - Status & Actions */}
                  <div className="flex items-center gap-4">
                    <div className="flex flex-col items-end gap-2">
                      <span className={`badge ${leave.type === 'ANNUAL' ? 'badge-success' : 
                        leave.type === 'SICK' ? 'badge-danger' : 
                        leave.type === 'PERSONAL' ? 'badge-info' : 'badge-neutral'}`}>
                        {leave.type}
                      </span>
                      <span className={statusColors[leave.status]}>{leave.status}</span>
                    </div>
                    
                    {leave.status === 'PENDING' && (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleUpdateStatus(leave.id, 'APPROVED')}
                          className="p-2 text-emerald-400 hover:bg-emerald-500/10 rounded-lg transition-colors"
                          title="Approve"
                        >
                          <CheckCircle className="w-6 h-6" />
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(leave.id, 'REJECTED')}
                          className="p-2 text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                          title="Reject"
                        >
                          <XCircle className="w-6 h-6" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      ) : (
        <div className="card p-12 text-center">
          <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-4" />
          <p className="text-slate-400">No leave requests found</p>
        </div>
      )}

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

