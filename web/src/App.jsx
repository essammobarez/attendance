import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

// Layouts
import DashboardLayout from './components/layouts/DashboardLayout';

// Pages
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Attendance from './pages/Attendance';
import MyAttendance from './pages/MyAttendance';
import Employees from './pages/Employees';
import EmployeeDetail from './pages/EmployeeDetail';
import Leaves from './pages/Leaves';
import MyLeaves from './pages/MyLeaves';
import Departments from './pages/Departments';
import Profile from './pages/Profile';
import Reports from './pages/Reports';
import CheckInOut from './pages/CheckInOut';
import Settings from './pages/Settings';

// Loading component
const LoadingScreen = () => (
  <div className="min-h-screen bg-dark-400 flex items-center justify-center">
    <div className="flex flex-col items-center gap-4">
      <div className="relative">
        <div className="w-16 h-16 border-4 border-primary-500/30 rounded-full animate-spin border-t-primary-500" />
      </div>
      <p className="text-slate-400 animate-pulse">Loading...</p>
    </div>
  </div>
);

// Protected Route wrapper
const ProtectedRoute = ({ children, requireManager = false, requireAdmin = false }) => {
  const { isAuthenticated, loading, canManage, canAdminister } = useAuth();

  if (loading) return <LoadingScreen />;

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireAdmin && !canAdminister) {
    return <Navigate to="/dashboard" replace />;
  }

  if (requireManager && !canManage) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

// Public Route wrapper (redirects to dashboard if logged in)
const PublicRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();

  if (loading) return <LoadingScreen />;

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

function App() {
  const { loading } = useAuth();

  if (loading) {
    return <LoadingScreen />;
  }

  return (
    <Routes>
      {/* Public Routes */}
      <Route
        path="/login"
        element={
          <PublicRoute>
            <Login />
          </PublicRoute>
        }
      />

      {/* Protected Routes */}
      <Route
        path="/"
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/dashboard" replace />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="my-attendance" element={<MyAttendance />} />
        <Route path="my-leaves" element={<MyLeaves />} />
        <Route path="profile" element={<Profile />} />
        
        {/* Manager+ Routes */}
        <Route
          path="attendance"
          element={
            <ProtectedRoute requireManager>
              <Attendance />
            </ProtectedRoute>
          }
        />
        <Route
          path="leaves"
          element={
            <ProtectedRoute requireManager>
              <Leaves />
            </ProtectedRoute>
          }
        />
        <Route
          path="reports"
          element={
            <ProtectedRoute requireManager>
              <Reports />
            </ProtectedRoute>
          }
        />
        
        {/* Admin/HR Routes */}
        <Route
          path="check-in-out"
          element={
            <ProtectedRoute requireAdmin>
              <CheckInOut />
            </ProtectedRoute>
          }
        />
        <Route
          path="employees"
          element={
            <ProtectedRoute requireManager>
              <Employees />
            </ProtectedRoute>
          }
        />
        <Route
          path="employees/:id"
          element={
            <ProtectedRoute requireManager>
              <EmployeeDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="departments"
          element={
            <ProtectedRoute requireAdmin>
              <Departments />
            </ProtectedRoute>
          }
        />
        <Route
          path="settings"
          element={
            <ProtectedRoute requireAdmin>
              <Settings />
            </ProtectedRoute>
          }
        />
      </Route>

      {/* Catch all */}
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}

export default App;

