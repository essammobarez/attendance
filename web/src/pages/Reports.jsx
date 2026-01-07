import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import api from '../utils/api';
import {
  FileBarChart,
  Download,
  Calendar,
  Users,
  Clock,
  TrendingUp,
  Building2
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
import { Bar, Doughnut, Line } from 'react-chartjs-2';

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

export default function Reports() {
  const [loading, setLoading] = useState(true);
  const [monthlySummary, setMonthlySummary] = useState(null);
  const [departmentStats, setDepartmentStats] = useState([]);
  const [attendanceChart, setAttendanceChart] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  useEffect(() => {
    fetchReportData();
  }, [selectedMonth, selectedYear]);

  const fetchReportData = async () => {
    setLoading(true);
    try {
      const [summaryRes, deptRes, chartRes] = await Promise.all([
        api.get(`/dashboard/monthly-summary?month=${selectedMonth}&year=${selectedYear}`),
        api.get('/dashboard/department-stats'),
        api.get('/dashboard/attendance-chart?days=30')
      ]);

      setMonthlySummary(summaryRes.data.data);
      setDepartmentStats(deptRes.data.data);
      setAttendanceChart(chartRes.data.data);
    } catch (error) {
      console.error('Failed to fetch report data:', error);
    } finally {
      setLoading(false);
    }
  };

  const chartOptions = {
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

  const attendanceLineData = attendanceChart ? {
    labels: attendanceChart.map(d => d.day),
    datasets: [
      {
        label: 'Present',
        data: attendanceChart.map(d => d.present),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        fill: true,
        tension: 0.4,
      },
      {
        label: 'Late',
        data: attendanceChart.map(d => d.late),
        borderColor: '#f59e0b',
        backgroundColor: 'rgba(245, 158, 11, 0.1)',
        fill: true,
        tension: 0.4,
      }
    ]
  } : null;

  const departmentDoughnutData = {
    labels: departmentStats.map(d => d.name),
    datasets: [{
      data: departmentStats.map(d => d.totalEmployees),
      backgroundColor: [
        'rgba(14, 165, 233, 0.8)',
        'rgba(16, 185, 129, 0.8)',
        'rgba(139, 92, 246, 0.8)',
        'rgba(245, 158, 11, 0.8)',
        'rgba(244, 63, 94, 0.8)',
        'rgba(6, 182, 212, 0.8)',
      ],
      borderWidth: 0,
    }]
  };

  const departmentAttendanceData = {
    labels: departmentStats.map(d => d.name),
    datasets: [{
      label: 'Attendance Rate',
      data: departmentStats.map(d => d.attendanceRate),
      backgroundColor: 'rgba(14, 165, 233, 0.8)',
      borderRadius: 8,
    }]
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary-500/30 rounded-full animate-spin border-t-primary-500" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-white">Reports & Analytics</h1>
          <p className="text-slate-400 mt-1">Comprehensive attendance and HR analytics</p>
        </div>
        <div className="flex gap-3">
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
            className="input w-36"
          >
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {new Date(2024, i).toLocaleDateString('en-US', { month: 'long' })}
              </option>
            ))}
          </select>
          <select
            value={selectedYear}
            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
            className="input w-28"
          >
            {[2024, 2025, 2026].map((year) => (
              <option key={year} value={year}>{year}</option>
            ))}
          </select>
          <button className="btn-primary">
            <Download className="w-5 h-5" />
            Export
          </button>
        </div>
      </div>

      {/* Monthly Summary Stats */}
      {monthlySummary && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="stat-card"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-400 mb-1">Work Days</p>
                <p className="text-3xl font-bold text-white">{monthlySummary.workDays}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-500 to-cyan-500 
                            flex items-center justify-center">
                <Calendar className="w-6 h-6 text-white" />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="stat-card"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-400 mb-1">Total Attendance</p>
                <p className="text-3xl font-bold text-white">{monthlySummary.totalAttendance}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-emerald-500 to-green-600 
                            flex items-center justify-center">
                <Users className="w-6 h-6 text-white" />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="stat-card"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-400 mb-1">Avg Work Hours</p>
                <p className="text-3xl font-bold text-white">{monthlySummary.avgWorkHours}h</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600 
                            flex items-center justify-center">
                <Clock className="w-6 h-6 text-white" />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="stat-card"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-400 mb-1">Leaves Approved</p>
                <p className="text-3xl font-bold text-white">{monthlySummary.leavesApproved}</p>
              </div>
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 
                            flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-white" />
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Attendance Trend */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-2 card p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-6">Attendance Trend (Last 30 Days)</h3>
          <div className="h-72">
            {attendanceLineData && (
              <Line data={attendanceLineData} options={chartOptions} />
            )}
          </div>
        </motion.div>

        {/* Department Distribution */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="card p-6"
        >
          <h3 className="text-lg font-semibold text-white mb-6">Employees by Department</h3>
          <div className="h-72 flex items-center justify-center">
            <Doughnut 
              data={departmentDoughnutData} 
              options={{
                ...chartOptions,
                cutout: '60%',
              }} 
            />
          </div>
        </motion.div>
      </div>

      {/* Department Attendance Rates */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="card p-6"
      >
        <h3 className="text-lg font-semibold text-white mb-6">Department Attendance Rates (Today)</h3>
        <div className="h-72">
          <Bar 
            data={departmentAttendanceData} 
            options={{
              ...chartOptions,
              scales: {
                ...chartOptions.scales,
                y: {
                  ...chartOptions.scales.y,
                  max: 100,
                  ticks: {
                    ...chartOptions.scales.y.ticks,
                    callback: (value) => `${value}%`
                  }
                }
              }
            }} 
          />
        </div>
      </motion.div>

      {/* Department Details Table */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7 }}
        className="card"
      >
        <div className="p-4 border-b border-slate-700/50">
          <h3 className="text-lg font-semibold text-white">Department Overview</h3>
        </div>
        <div className="table-container">
          <table className="table">
            <thead>
              <tr>
                <th>Department</th>
                <th>Total Employees</th>
                <th>Present Today</th>
                <th>Attendance Rate</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {departmentStats.map((dept) => (
                <tr key={dept.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-primary-500 to-cyan-500
                                    flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-white" />
                      </div>
                      <span className="font-medium text-slate-200">{dept.name}</span>
                    </div>
                  </td>
                  <td className="text-slate-300">{dept.totalEmployees}</td>
                  <td className="text-slate-300">{dept.presentEmployees}</td>
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden max-w-[100px]">
                        <div 
                          className={`h-full rounded-full ${
                            dept.attendanceRate >= 80 ? 'bg-emerald-500' :
                            dept.attendanceRate >= 60 ? 'bg-amber-500' : 'bg-rose-500'
                          }`}
                          style={{ width: `${dept.attendanceRate}%` }}
                        />
                      </div>
                      <span className="text-slate-300 text-sm">{dept.attendanceRate}%</span>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${
                      dept.attendanceRate >= 80 ? 'badge-success' :
                      dept.attendanceRate >= 60 ? 'badge-warning' : 'badge-danger'
                    }`}>
                      {dept.attendanceRate >= 80 ? 'Good' :
                       dept.attendanceRate >= 60 ? 'Fair' : 'Low'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}

