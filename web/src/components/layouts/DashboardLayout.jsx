import { useState, useEffect, useRef } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import {
  LayoutDashboard,
  Users,
  Calendar,
  Clock,
  Building2,
  FileBarChart,
  Bell,
  LogOut,
  Menu,
  X,
  ChevronDown,
  User,
  Settings,
  CalendarCheck,
  CalendarDays,
  ClipboardCheck,
  Cog
} from 'lucide-react';

const Sidebar = ({ isOpen, onClose }) => {
  const { user, canManage, canAdminister, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Check if user is Admin or HR
  const isAdminOrHR = user?.role === 'ADMIN' || user?.role === 'HR_MANAGER';

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    // Admin/HR: Check-in/out page
    ...(isAdminOrHR ? [
      { to: '/check-in-out', icon: ClipboardCheck, label: 'Daily Check In/Out', highlight: true },
    ] : []),
    // Employee: View only attendance
    { to: '/my-attendance', icon: Clock, label: 'My Attendance' },
    { to: '/my-leaves', icon: CalendarCheck, label: 'My Leaves' },
    // Manager+ features
    ...(canManage ? [
      { to: '/attendance', icon: CalendarDays, label: 'Attendance Records', divider: true },
      { to: '/leaves', icon: Calendar, label: 'Leave Requests' },
      { to: '/employees', icon: Users, label: 'Employees' },
      { to: '/reports', icon: FileBarChart, label: 'Reports' },
    ] : []),
    ...(canAdminister ? [
      { to: '/departments', icon: Building2, label: 'Departments' },
      { to: '/settings', icon: Cog, label: 'Settings' },
    ] : []),
  ];

  return (
    <>
      {/* Mobile overlay */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 lg:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside
        className={`fixed lg:static inset-y-0 left-0 z-50 w-72 bg-dark-300/95 backdrop-blur-xl
                   border-r border-slate-700/50 flex flex-col transition-transform duration-300 ease-in-out
                   ${isOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0`}
      >
        {/* Logo */}
        <div className="p-6 border-b border-slate-700/50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-cyan-500 
                          flex items-center justify-center shadow-lg shadow-primary-500/25">
              <Clock className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="font-display font-bold text-lg text-white">AttendanceHR</h1>
              <p className="text-xs text-slate-500">Management System</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 overflow-y-auto">
          <ul className="space-y-1">
            {navItems.map((item, index) => (
              <li key={item.to}>
                {item.divider && (
                  <div className="my-4 border-t border-slate-700/50" />
                )}
                <NavLink
                  to={item.to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
                    ${isActive 
                      ? 'bg-primary-500/10 text-primary-400 border border-primary-500/20' 
                      : item.highlight
                        ? 'text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 hover:bg-emerald-500/20'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700/30'
                    }`
                  }
                >
                  <item.icon className="w-5 h-5" />
                  <span className="font-medium">{item.label}</span>
                  {item.highlight && (
                    <span className="ml-auto text-[10px] bg-emerald-500 text-white px-1.5 py-0.5 rounded-full">
                      NEW
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {/* User section */}
        <div className="p-4 border-t border-slate-700/50">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-700/30">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-500 to-purple-600
                          flex items-center justify-center text-white font-semibold">
              {user?.employee?.firstName?.[0]}{user?.employee?.lastName?.[0]}
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-slate-200 truncate">
                {user?.employee?.firstName} {user?.employee?.lastName}
              </p>
              <p className="text-xs text-slate-500 truncate">{user?.role?.replace('_', ' ')}</p>
            </div>
            <button
              onClick={handleLogout}
              className="p-2 text-slate-400 hover:text-rose-400 rounded-lg hover:bg-slate-700/50 transition-colors"
              title="Logout"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};

const Header = ({ onMenuClick }) => {
  const { user, logout } = useAuth();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const navigate = useNavigate();
  const profileRef = useRef(null);
  const notifRef = useRef(null);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Close dropdowns when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfile(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="h-16 bg-dark-300/80 backdrop-blur-xl border-b border-slate-700/50 
                      flex items-center justify-between px-4 lg:px-6 sticky top-0 z-30">
      {/* Left side */}
      <div className="flex items-center gap-4">
        <button
          onClick={onMenuClick}
          className="lg:hidden p-2 text-slate-400 hover:text-slate-200 rounded-lg hover:bg-slate-700/50"
        >
          <Menu className="w-6 h-6" />
        </button>
        
        <div className="hidden sm:block">
          <h2 className="text-lg font-semibold text-slate-200">
            Welcome back, {user?.employee?.firstName}!
          </h2>
          <p className="text-sm text-slate-500">
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
        </div>
      </div>

      {/* Right side */}
      <div className="flex items-center gap-2">
        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setShowNotifications(!showNotifications)}
            className="p-2.5 text-slate-400 hover:text-slate-200 rounded-xl hover:bg-slate-700/50 
                     transition-colors relative"
          >
            <Bell className="w-5 h-5" />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-rose-500 rounded-full" />
          </button>
          
          <AnimatePresence>
            {showNotifications && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 mt-2 w-80 card p-4 shadow-2xl"
              >
                <h3 className="font-semibold text-slate-200 mb-3">Notifications</h3>
                <div className="space-y-3">
                  <p className="text-sm text-slate-500 text-center py-4">
                    No new notifications
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Profile dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            onClick={() => setShowProfile(!showProfile)}
            className="flex items-center gap-2 p-2 rounded-xl hover:bg-slate-700/50 transition-colors"
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-500 to-cyan-500
                          flex items-center justify-center text-white text-sm font-semibold">
              {user?.employee?.firstName?.[0]}{user?.employee?.lastName?.[0]}
            </div>
            <ChevronDown className="w-4 h-4 text-slate-400" />
          </button>

          <AnimatePresence>
            {showProfile && (
              <motion.div
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 mt-2 w-56 card p-2 shadow-2xl"
              >
                <button
                  onClick={() => { navigate('/profile'); setShowProfile(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 
                           hover:bg-slate-700/50 transition-colors"
                >
                  <User className="w-4 h-4" />
                  <span>My Profile</span>
                </button>
                <button
                  onClick={() => { navigate('/profile'); setShowProfile(false); }}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-slate-300 
                           hover:bg-slate-700/50 transition-colors"
                >
                  <Settings className="w-4 h-4" />
                  <span>Settings</span>
                </button>
                <div className="my-2 border-t border-slate-700/50" />
                <button
                  onClick={handleLogout}
                  className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-rose-400 
                           hover:bg-rose-500/10 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
};

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-dark-400 flex">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      
      <div className="flex-1 flex flex-col min-h-screen lg:ml-0">
        <Header onMenuClick={() => setSidebarOpen(true)} />
        
        <main className="flex-1 p-4 lg:p-6 overflow-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>
    </div>
  );
}

