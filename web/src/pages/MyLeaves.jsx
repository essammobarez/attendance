import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../utils/api';
import toast from 'react-hot-toast';
import {
  Calendar,
  Plus,
  Clock,
  CheckCircle,
  XCircle,
  X,
  CalendarDays,
  FileText,
  AlertCircle
} from 'lucide-react';

const statusColors = {
  PENDING: 'badge-warning',
  APPROVED: 'badge-success',
  REJECTED: 'badge-danger',
  CANCELLED: 'badge-neutral'
};

const leaveTypes = [
  { value: 'ANNUAL', label: 'Annual Leave', color: 'emerald' },
  { value: 'SICK', label: 'Sick Leave', color: 'rose' },
  { value: 'PERSONAL', label: 'Personal Leave', color: 'violet' },
  { value: 'EMERGENCY', label: 'Emergency Leave', color: 'amber' },
  { value: 'MATERNITY', label: 'Maternity Leave', color: 'pink' },
  { value: 'PATERNITY', label: 'Paternity Leave', color: 'blue' },
  { value: 'UNPAID', label: 'Unpaid Leave', color: 'slate' }
];

// Request Leave Modal
const RequestLeaveModal = ({ isOpen, onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    type: 'ANNUAL',
    startDate: '',
    endDate: '',
    reason: ''
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/leaves', formData);
      toast.success('Leave request submitted');
      onSuccess();
      onClose();
      setFormData({ type: 'ANNUAL', startDate: '', endDate: '', reason: '' });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to submit request');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className="relative w-full max-w-md card p-6"
      >
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-semibold text-white">Request Leave</h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-slate-700/50">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Leave Type</label>
            <select
              value={formData.type}
              onChange={(e) => setFormData({ ...formData, type: e.target.value })}
              className="input"
              required
            >
              {leaveTypes.map((type) => (
                <option key={type.value} value={type.value}>{type.label}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Start Date</label>
              <input
                type="date"
                value={formData.startDate}
                onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                className="input"
                min={new Date().toISOString().split('T')[0]}
                required
              />
            </div>
            <div>
              <label className="label">End Date</label>
              <input
                type="date"
                value={formData.endDate}
                onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                className="input"
                min={formData.startDate || new Date().toISOString().split('T')[0]}
                required
              />
            </div>
          </div>

          <div>
            <label className="label">Reason (Optional)</label>
            <textarea
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              className="input min-h-[100px] resize-none"
              placeholder="Provide a reason for your leave request..."
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">
              Cancel
            </button>
            <button type="submit" disabled={loading} className="btn-primary flex-1">
              {loading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Submit Request'
              )}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default function MyLeaves() {
  const [leaves, setLeaves] = useState([]);
  const [balance, setBalance] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [leavesRes, balanceRes] = await Promise.all([
        api.get('/leaves/my-leaves?limit=50'),
        api.get('/leaves/balance')
      ]);
      setLeaves(leavesRes.data.data);
      setBalance(balanceRes.data.data.balance);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = async (id) => {
    if (!confirm('Are you sure you want to cancel this leave request?')) return;
    
    try {
      await api.put(`/leaves/${id}/cancel`);
      toast.success('Leave request cancelled');
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to cancel');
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">My Leaves</h1>
          <p className="text-slate-400 mt-1">View and request time off</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn-primary">
          <Plus className="w-5 h-5" />
          Request Leave
        </button>
      </div>

      {/* Leave Balance */}
      {balance && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="card p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-4">Leave Balance</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-4">
            {Object.entries(balance).map(([type, data]) => (
              <div key={type} className="text-center">
                <div className="relative w-16 h-16 mx-auto mb-2">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="32"
                      cy="32"
                      r="28"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="none"
                      className="text-slate-700"
                    />
                    <circle
                      cx="32"
                      cy="32"
                      r="28"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="none"
                      strokeDasharray={175.9}
                      strokeDashoffset={175.9 * (1 - data.remaining / data.total)}
                      className="text-primary-500 transition-all duration-500"
                    />
                  </svg>
                  <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-white">
                    {data.remaining}
                  </span>
                </div>
                <p className="text-xs text-slate-400">{type.replace('_', ' ')}</p>
                <p className="text-xs text-slate-500">{data.used}/{data.total} used</p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Leave History */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="card"
      >
        <div className="p-4 border-b border-slate-700/50">
          <h3 className="text-lg font-semibold text-white">Leave History</h3>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <div className="w-10 h-10 border-4 border-primary-500/30 rounded-full animate-spin border-t-primary-500" />
          </div>
        ) : leaves.length > 0 ? (
          <div className="divide-y divide-slate-700/30">
            <AnimatePresence>
              {leaves.map((leave, index) => (
                <motion.div
                  key={leave.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className="p-4 hover:bg-slate-700/10 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="flex items-center gap-4 flex-1">
                      <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                        leave.type === 'ANNUAL' ? 'bg-emerald-500/20 text-emerald-400' :
                        leave.type === 'SICK' ? 'bg-rose-500/20 text-rose-400' :
                        leave.type === 'PERSONAL' ? 'bg-violet-500/20 text-violet-400' :
                        'bg-amber-500/20 text-amber-400'
                      }`}>
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="font-medium text-slate-200">{leave.type.replace('_', ' ')} Leave</p>
                        <div className="flex items-center gap-2 text-sm text-slate-400">
                          <CalendarDays className="w-4 h-4" />
                          <span>
                            {new Date(leave.startDate).toLocaleDateString('en-US', { 
                              day: 'numeric', month: 'short' 
                            })} - {new Date(leave.endDate).toLocaleDateString('en-US', { 
                              day: 'numeric', month: 'short', year: 'numeric' 
                            })}
                          </span>
                          <span className="text-slate-500">
                            ({calculateDays(leave.startDate, leave.endDate)} days)
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className={statusColors[leave.status]}>{leave.status}</span>
                      {leave.status === 'PENDING' && (
                        <button
                          onClick={() => handleCancel(leave.id)}
                          className="btn-ghost text-rose-400 hover:text-rose-300 py-1.5 px-3 text-sm"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>
                  
                  {leave.reason && (
                    <div className="mt-3 ml-14 flex items-start gap-2 text-sm text-slate-400">
                      <FileText className="w-4 h-4 mt-0.5" />
                      <p>{leave.reason}</p>
                    </div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        ) : (
          <div className="p-12 text-center">
            <Calendar className="w-12 h-12 text-slate-600 mx-auto mb-4" />
            <p className="text-slate-400">No leave requests yet</p>
            <button 
              onClick={() => setShowModal(true)} 
              className="btn-primary mt-4"
            >
              <Plus className="w-5 h-5" />
              Request Leave
            </button>
          </div>
        )}
      </motion.div>

      {/* Request Leave Modal */}
      <AnimatePresence>
        {showModal && (
          <RequestLeaveModal
            isOpen={showModal}
            onClose={() => setShowModal(false)}
            onSuccess={fetchData}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

