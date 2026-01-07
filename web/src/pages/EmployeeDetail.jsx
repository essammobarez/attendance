import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import api from '../utils/api';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import {
  User,
  Mail,
  Phone,
  Building2,
  Calendar,
  Clock,
  ArrowLeft,
  Edit,
  Save,
  X,
  Briefcase,
  Hash,
  DollarSign,
  Lock,
  Eye,
  EyeOff
} from 'lucide-react';

const statusColors = {
  PRESENT: 'badge-success',
  LATE: 'badge-warning',
  ABSENT: 'badge-danger',
  EARLY_LEAVE: 'badge-warning',
  ON_LEAVE: 'badge-info'
};

const leaveStatusColors = {
  PENDING: 'badge-warning',
  APPROVED: 'badge-success',
  REJECTED: 'badge-danger',
  CANCELLED: 'badge-neutral'
};

export default function EmployeeDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { canAdminister } = useAuth();
  const [employee, setEmployee] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [editData, setEditData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    phone: '',
    position: '',
    departmentId: '',
    status: '',
    salary: '',
    role: '',
    birthDate: '',
    hireDate: ''
  });

  useEffect(() => {
    fetchData();
  }, [id]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [empRes, deptRes] = await Promise.all([
        api.get(`/employees/${id}`),
        api.get('/departments')
      ]);
      const emp = empRes.data.data;
      setEmployee(emp);
      setDepartments(deptRes.data.data);
      setEditData({
        firstName: emp.firstName || '',
        lastName: emp.lastName || '',
        email: emp.user?.email || '',
        password: '', // Password field starts empty
        phone: emp.phone || '',
        position: emp.position || '',
        departmentId: emp.departmentId || '',
        status: emp.status || 'ACTIVE',
        salary: emp.salary || '',
        role: emp.user?.role || 'EMPLOYEE',
        birthDate: emp.birthDate ? emp.birthDate.split('T')[0] : '',
        hireDate: emp.hireDate ? emp.hireDate.split('T')[0] : ''
      });
    } catch (error) {
      toast.error('Failed to load employee details');
      navigate('/employees');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      // Build the update payload
      const payload = {
        firstName: editData.firstName,
        lastName: editData.lastName,
        phone: editData.phone || null,
        position: editData.position,
        departmentId: editData.departmentId,
        status: editData.status,
        role: editData.role,
        birthDate: editData.birthDate || null,
        hireDate: editData.hireDate || null,
      };
      
      // Only include salary if it's a valid number
      if (editData.salary !== '' && !isNaN(parseFloat(editData.salary))) {
        payload.salary = parseFloat(editData.salary);
      }
      
      // Only include email if changed
      if (editData.email !== employee.user?.email) {
        payload.email = editData.email;
      }
      
      // Only include password if user entered a new one
      if (editData.password && editData.password.length >= 6) {
        payload.password = editData.password;
      }

      await api.put(`/employees/${id}`, payload);
      toast.success('Employee updated successfully');
      setEditing(false);
      setEditData(prev => ({ ...prev, password: '' })); // Clear password field
      fetchData();
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update employee');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditing(false);
    // Reset edit data to original
    setEditData({
      firstName: employee.firstName || '',
      lastName: employee.lastName || '',
      email: employee.user?.email || '',
      password: '',
      phone: employee.phone || '',
      position: employee.position || '',
      departmentId: employee.departmentId || '',
      status: employee.status || 'ACTIVE',
      salary: employee.salary || '',
      role: employee.user?.role || 'EMPLOYEE',
      birthDate: employee.birthDate ? employee.birthDate.split('T')[0] : '',
      hireDate: employee.hireDate ? employee.hireDate.split('T')[0] : ''
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-10 h-10 border-4 border-primary-500/30 rounded-full animate-spin border-t-primary-500" />
      </div>
    );
  }

  if (!employee) {
    return (
      <div className="text-center py-12">
        <p className="text-slate-400">Employee not found</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Back Button */}
      <button
        onClick={() => navigate('/employees')}
        className="btn-ghost"
      >
        <ArrowLeft className="w-5 h-5" />
        Back to Employees
      </button>

      {/* Employee Profile Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="card p-6"
      >
        {/* Header with Avatar and Actions */}
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 mb-6">
          <div className="flex items-center gap-6">
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-br from-primary-500 to-cyan-500
                          flex items-center justify-center text-white text-3xl font-bold shadow-xl">
              {employee.firstName[0]}{employee.lastName[0]}
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white">
                {employee.firstName} {employee.lastName}
              </h1>
              <p className="text-slate-400">{employee.position}</p>
              <p className="text-sm text-slate-500 font-mono mt-1">{employee.employeeCode}</p>
              <div className="flex items-center gap-2 mt-2">
                <span className={`badge ${
                  employee.status === 'ACTIVE' ? 'badge-success' :
                  employee.status === 'ON_LEAVE' ? 'badge-warning' :
                  employee.status === 'TERMINATED' ? 'badge-danger' : 'badge-neutral'
                }`}>
                  {employee.status}
                </span>
                <span className={`badge ${
                  employee.user?.role === 'ADMIN' ? 'badge-danger' :
                  employee.user?.role === 'HR_MANAGER' ? 'badge-info' :
                  employee.user?.role === 'MANAGER' ? 'badge-warning' : 'badge-neutral'
                }`}>
                  {employee.user?.role?.replace('_', ' ')}
                </span>
              </div>
            </div>
          </div>

          {canAdminister && (
            <div className="flex gap-2">
              {editing ? (
                <>
                  <button onClick={handleCancel} className="btn-secondary">
                    <X className="w-4 h-4" />
                    Cancel
                  </button>
                  <button onClick={handleSave} disabled={saving} className="btn-primary">
                    {saving ? (
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <Save className="w-4 h-4" />
                        Save Changes
                      </>
                    )}
                  </button>
                </>
              ) : (
                <button onClick={() => setEditing(true)} className="btn-primary">
                  <Edit className="w-4 h-4" />
                  Edit Employee
                </button>
              )}
            </div>
          )}
        </div>

        {/* Edit Form or View Mode */}
        {editing ? (
          <div className="space-y-6 pt-6 border-t border-slate-700/50">
            {/* Personal Information */}
            <div>
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <User className="w-5 h-5 text-primary-400" />
                Personal Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">First Name</label>
                  <input
                    type="text"
                    value={editData.firstName}
                    onChange={(e) => setEditData({ ...editData, firstName: e.target.value })}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">Last Name</label>
                  <input
                    type="text"
                    value={editData.lastName}
                    onChange={(e) => setEditData({ ...editData, lastName: e.target.value })}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input
                    type="tel"
                    value={editData.phone}
                    onChange={(e) => setEditData({ ...editData, phone: e.target.value })}
                    className="input"
                    placeholder="+1234567890"
                  />
                </div>
                <div>
                  <label className="label">Birth Date</label>
                  <input
                    type="date"
                    value={editData.birthDate}
                    onChange={(e) => setEditData({ ...editData, birthDate: e.target.value })}
                    className="input"
                  />
                </div>
              </div>
            </div>

            {/* Account Information */}
            <div>
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Mail className="w-5 h-5 text-cyan-400" />
                Account Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Email Address</label>
                  <input
                    type="email"
                    value={editData.email}
                    onChange={(e) => setEditData({ ...editData, email: e.target.value })}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">New Password (leave empty to keep current)</label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      value={editData.password}
                      onChange={(e) => setEditData({ ...editData, password: e.target.value })}
                      className="input pr-10"
                      placeholder="••••••••"
                      minLength={6}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Job Information */}
            <div>
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Briefcase className="w-5 h-5 text-violet-400" />
                Job Information
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="label">Position / Job Title</label>
                  <input
                    type="text"
                    value={editData.position}
                    onChange={(e) => setEditData({ ...editData, position: e.target.value })}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label className="label">Department</label>
                  <select
                    value={editData.departmentId}
                    onChange={(e) => setEditData({ ...editData, departmentId: e.target.value })}
                    className="input"
                    required
                  >
                    <option value="">Select Department</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Role / Access Level</label>
                  <select
                    value={editData.role}
                    onChange={(e) => setEditData({ ...editData, role: e.target.value })}
                    className="input"
                  >
                    <option value="EMPLOYEE">Employee</option>
                    <option value="MANAGER">Manager</option>
                    <option value="HR_MANAGER">HR Manager</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>
                <div>
                  <label className="label">Status</label>
                  <select
                    value={editData.status}
                    onChange={(e) => setEditData({ ...editData, status: e.target.value })}
                    className="input"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                    <option value="ON_LEAVE">On Leave</option>
                    <option value="TERMINATED">Terminated</option>
                  </select>
                </div>
                <div>
                  <label className="label">Hire Date</label>
                  <input
                    type="date"
                    value={editData.hireDate}
                    onChange={(e) => setEditData({ ...editData, hireDate: e.target.value })}
                    className="input"
                  />
                </div>
                <div>
                  <label className="label">Salary</label>
                  <input
                    type="number"
                    value={editData.salary}
                    onChange={(e) => setEditData({ ...editData, salary: e.target.value })}
                    className="input"
                    placeholder="0.00"
                  />
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* View Mode - Info Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 pt-6 border-t border-slate-700/50">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-700/50 flex items-center justify-center">
                <Mail className="w-5 h-5 text-slate-400" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Email</p>
                <p className="text-sm text-slate-200">{employee.user?.email}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-700/50 flex items-center justify-center">
                <Phone className="w-5 h-5 text-slate-400" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Phone</p>
                <p className="text-sm text-slate-200">{employee.phone || 'Not set'}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-700/50 flex items-center justify-center">
                <Building2 className="w-5 h-5 text-slate-400" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Department</p>
                <p className="text-sm text-slate-200">{employee.department?.name}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-700/50 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-slate-400" />
              </div>
              <div>
                <p className="text-xs text-slate-500">Hire Date</p>
                <p className="text-sm text-slate-200">
                  {new Date(employee.hireDate).toLocaleDateString()}
                </p>
              </div>
            </div>

            {employee.birthDate && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-700/50 flex items-center justify-center">
                  <User className="w-5 h-5 text-slate-400" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Birth Date</p>
                  <p className="text-sm text-slate-200">
                    {new Date(employee.birthDate).toLocaleDateString()}
                  </p>
                </div>
              </div>
            )}

            {employee.salary && (
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-700/50 flex items-center justify-center">
                  <DollarSign className="w-5 h-5 text-slate-400" />
                </div>
                <div>
                  <p className="text-xs text-slate-500">Salary</p>
                  <p className="text-sm text-slate-200">
                    ${employee.salary.toLocaleString()}
                  </p>
                </div>
              </div>
            )}
          </div>
        )}
      </motion.div>

      {/* Recent Activity - Only show in view mode */}
      {!editing && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Attendance */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="card"
          >
            <div className="p-4 border-b border-slate-700/50">
              <h3 className="font-semibold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary-400" />
                Recent Attendance
              </h3>
            </div>
            <div className="divide-y divide-slate-700/30">
              {employee.attendances?.length > 0 ? (
                employee.attendances.map((record) => (
                  <div key={record.id} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-200">
                        {new Date(record.date).toLocaleDateString('en-US', { 
                          weekday: 'short', day: 'numeric', month: 'short' 
                        })}
                      </p>
                      <p className="text-xs text-slate-500">
                        {record.checkIn 
                          ? new Date(record.checkIn).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                          : '--:--'} 
                        {' - '}
                        {record.checkOut 
                          ? new Date(record.checkOut).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
                          : '--:--'}
                      </p>
                    </div>
                    <span className={`badge ${statusColors[record.status] || 'badge-neutral'}`}>
                      {record.status?.replace('_', ' ')}
                    </span>
                  </div>
                ))
              ) : (
                <p className="p-4 text-center text-slate-500">No attendance records</p>
              )}
            </div>
          </motion.div>

          {/* Recent Leaves */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card"
          >
            <div className="p-4 border-b border-slate-700/50">
              <h3 className="font-semibold text-white flex items-center gap-2">
                <Calendar className="w-5 h-5 text-violet-400" />
                Recent Leave Requests
              </h3>
            </div>
            <div className="divide-y divide-slate-700/30">
              {employee.leaveRequests?.length > 0 ? (
                employee.leaveRequests.map((leave) => (
                  <div key={leave.id} className="p-4 flex items-center justify-between">
                    <div>
                      <p className="text-sm text-slate-200">{leave.type} Leave</p>
                      <p className="text-xs text-slate-500">
                        {new Date(leave.startDate).toLocaleDateString('en-US', { 
                          day: 'numeric', month: 'short' 
                        })} - {new Date(leave.endDate).toLocaleDateString('en-US', { 
                          day: 'numeric', month: 'short' 
                        })}
                      </p>
                    </div>
                    <span className={`badge ${leaveStatusColors[leave.status] || 'badge-neutral'}`}>
                      {leave.status}
                    </span>
                  </div>
                ))
              ) : (
                <p className="p-4 text-center text-slate-500">No leave requests</p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
