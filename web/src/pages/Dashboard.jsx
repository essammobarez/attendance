import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import {
  Users,
  Clock,
  Calendar,
  TrendingUp,
  UserCheck,
  UserX,
  AlertCircle,
  Coffee,
  ArrowUpRight,
  ArrowDownRight,
  MoreHorizontal,
  ClipboardCheck,
  Eye
} from 'lucide-react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  PointElement,
  LineElement
);

// Stat Card Component
const StatCard = ({ title, value, change, changeType, icon: Icon, color, delay = 0 }) => {
  const colors = {
    primary: 'from-primary-500 to-cyan-500',
    emerald: 'from-emerald-500 to-green-500',
    amber: 'from-amber-500 to-orange-500',
    rose: 'from-rose-500 to-pink-500',
    violet: 'from-violet-500 to-purple-500',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="stat-card group"
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-400 mb-1">{title}</p>
          <p className="text-3xl font-bold text-white font-display">{value}</p>
          {change && (
            <div className={`flex items-center gap-1 mt-2 text-sm ${
              changeType === 'increase' ? 'text-emerald-400' : 'text-rose-400'
            }`}>
              {changeType === 'increase' ? (
                <ArrowUpRight className="w-4 h-4" />
              ) : (
                <ArrowDownRight className="w-4 h-4" />
              )}
              <span>{change}</span>
            </div>
          )}
        </div>
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${colors[color]} 
                        flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </motion.div>
  );
};

// Quick Action Button
const QuickAction = ({ icon: Icon, label, onClick, color }) => (
  <button
    onClick={onClick}
    className={`flex flex-col items-center gap-2 p-4 rounded-xl bg-slate-700/30 
               hover:bg-slate-700/50 transition-all hover:scale-105 group`}
  >
    <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center 
                    group-hover:shadow-lg transition-shadow`}>
      <Icon className="w-6 h-6 text-white" />
    </div>
    <span className="text-sm text-slate-400 group-hover:text-slate-200">{label}</span>
  </button>
);

export default function Dashboard() {
  const { user, canManage } = useAuth();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [chartData, setChartData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [todayStatus, setTodayStatus] = useState(null);
  
  // Check if user is Admin or HR
  const isAdminOrHR = user?.role === 'ADMIN' || user?.role === 'HR_MANAGER';

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [statusRes, ...managerData] = await Promise.all([
        api.get('/attendance/today'),
        ...(canManage ? [
          api.get('/dashboard/stats'),
          api.get('/dashboard/attendance-chart?days=7'),
        ] : [])
      ]);

      setTodayStatus(statusRes.data.data);

      if (canManage && managerData.length > 0) {
        setStats(managerData[0].data.data);
        setChartData(managerData[1].data.data);
      }
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary-500/30 rounded-full animate-spin border-t-primary-500" />
      </div>
    );
  }

  const attendanceChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: '#94a3b8',
          usePointStyle: true,
          padding: 20,
        }
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#64748b' }
      },
      y: {
        grid: { color: 'rgba(148, 163, 184, 0.1)' },
        ticks: { color: '#64748b' }
      }
    }
  };

  const attendanceBarData = chartData ? {
    labels: chartData.map(d => d.day),
    datasets: [
      {
        label: 'Present',
        data: chartData.map(d => d.present),
        backgroundColor: 'rgba(16, 185, 129, 0.8)',
        borderRadius: 6,
      },
      {
        label: 'Late',
        data: chartData.map(d => d.late),
        backgroundColor: 'rgba(245, 158, 11, 0.8)',
        borderRadius: 6,
      },
      {
        label: 'Absent',
        data: chartData.map(d => d.absent),
        backgroundColor: 'rgba(244, 63, 94, 0.8)',
        borderRadius: 6,
      }
    ]
  } : null;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Dashboard</h1>
          <p className="text-slate-400 mt-1">Overview of your HR metrics</p>
        </div>
      </div>

      {/* Today's Status Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6"
      >
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <h2 className="text-lg font-semibold text-white mb-2">
              {isAdminOrHR ? 'Daily Attendance Management' : 'My Attendance Today'}
            </h2>
            <p className="text-slate-400">
              {new Date().toLocaleDateString('en-US', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </p>
            
            {/* Employee's own attendance status */}
            {!isAdminOrHR && todayStatus?.attendance && (
              <div className="mt-4 flex flex-wrap gap-4">
                {todayStatus.attendance.checkIn && (
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-sm text-slate-300">
                      Check-in: {new Date(todayStatus.attendance.checkIn).toLocaleTimeString()}
                    </span>
                  </div>
                )}
                {todayStatus.attendance.checkOut && (
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-rose-500" />
                    <span className="text-sm text-slate-300">
                      Check-out: {new Date(todayStatus.attendance.checkOut).toLocaleTimeString()}
                    </span>
                  </div>
                )}
                {todayStatus.attendance.workHours && (
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-primary-500" />
                    <span className="text-sm text-slate-300">
                      Work Hours: {todayStatus.attendance.workHours.toFixed(2)}h
                    </span>
                  </div>
                )}
              </div>
            )}

            {/* Employee not checked in message */}
            {!isAdminOrHR && !todayStatus?.attendance && (
              <p className="mt-4 text-slate-500 text-sm">
                Your attendance will be recorded by HR/Admin
              </p>
            )}
          </div>

          <div className="flex gap-3">
            {/* Admin/HR: Go to Check-in/out page */}
            {isAdminOrHR && (
              <button 
                onClick={() => navigate('/check-in-out')} 
                className="btn-primary py-3 px-6"
              >
                <ClipboardCheck className="w-5 h-5" />
                Record Attendance
              </button>
            )}

            {/* Employee: View attendance history */}
            {!isAdminOrHR && (
              <button 
                onClick={() => navigate('/my-attendance')} 
                className="btn-secondary py-3 px-6"
              >
                <Eye className="w-5 h-5" />
                View My History
              </button>
            )}
          </div>
        </div>
      </motion.div>

      {/* Manager/Admin Stats */}
      {canManage && stats && (
        <>
          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Total Employees"
              value={stats.overview.totalEmployees}
              change="+2 this month"
              changeType="increase"
              icon={Users}
              color="primary"
              delay={0.1}
            />
            <StatCard
              title="Present Today"
              value={stats.todayStats.present}
              icon={UserCheck}
              color="emerald"
              delay={0.2}
            />
            <StatCard
              title="Late Today"
              value={stats.todayStats.late}
              icon={AlertCircle}
              color="amber"
              delay={0.3}
            />
            <StatCard
              title="Pending Leaves"
              value={stats.pendingActions.leaveRequests}
              icon={Calendar}
              color="violet"
              delay={0.4}
            />
          </div>

          {/* Charts Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Attendance Chart */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5 }}
              className="lg:col-span-2 card p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-white">Weekly Attendance</h3>
                <button className="btn-ghost p-2">
                  <MoreHorizontal className="w-5 h-5" />
                </button>
              </div>
              <div className="h-72">
                {attendanceBarData && (
                  <Bar data={attendanceBarData} options={attendanceChartOptions} />
                )}
              </div>
            </motion.div>

            {/* Today's Summary */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="card p-6"
            >
              <h3 className="text-lg font-semibold text-white mb-6">Today's Summary</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                  <div className="flex items-center gap-3">
                    <UserCheck className="w-5 h-5 text-emerald-400" />
                    <span className="text-slate-300">Present</span>
                  </div>
                  <span className="text-2xl font-bold text-emerald-400">{stats.todayStats.present}</span>
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-amber-500/10 border border-amber-500/20">
                  <div className="flex items-center gap-3">
                    <AlertCircle className="w-5 h-5 text-amber-400" />
                    <span className="text-slate-300">Late</span>
                  </div>
                  <span className="text-2xl font-bold text-amber-400">{stats.todayStats.late}</span>
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-rose-500/10 border border-rose-500/20">
                  <div className="flex items-center gap-3">
                    <UserX className="w-5 h-5 text-rose-400" />
                    <span className="text-slate-300">Absent</span>
                  </div>
                  <span className="text-2xl font-bold text-rose-400">{stats.todayStats.absent}</span>
                </div>
                <div className="flex items-center justify-between p-4 rounded-xl bg-violet-500/10 border border-violet-500/20">
                  <div className="flex items-center gap-3">
                    <Coffee className="w-5 h-5 text-violet-400" />
                    <span className="text-slate-300">On Leave</span>
                  </div>
                  <span className="text-2xl font-bold text-violet-400">{stats.todayStats.onLeave}</span>
                </div>
              </div>
            </motion.div>
          </div>
        </>
      )}

      {/* Quick Actions */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="card p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-4">Quick Actions</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <QuickAction
            icon={Calendar}
            label="Request Leave"
            color="bg-gradient-to-br from-violet-500 to-purple-600"
          />
          <QuickAction
            icon={Clock}
            label="View History"
            color="bg-gradient-to-br from-primary-500 to-cyan-500"
          />
          <QuickAction
            icon={TrendingUp}
            label="My Reports"
            color="bg-gradient-to-br from-emerald-500 to-green-600"
          />
          <QuickAction
            icon={Users}
            label="Team"
            color="bg-gradient-to-br from-amber-500 to-orange-500"
          />
        </div>
      </motion.div>
    </div>
  );
}

