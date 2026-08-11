import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, ProtectedRoute, useAuth } from './auth/AuthContext';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProgramsPage from './pages/ProgramsPage';
import WorkoutSessionPage from './pages/WorkoutSessionPage';
import WorkoutResultPage from './pages/WorkoutResultPage';
import NavBar from './pages/NavBar';

function AppRoutes() {
  const { user } = useAuth();

  return (
    <>
      {user && <NavBar />}
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
        <Route path="/register" element={user ? <Navigate to="/" replace /> : <RegisterPage />} />
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/programs"
          element={
            <ProtectedRoute>
              <ProgramsPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/workout/:sessionId"
          element={
            <ProtectedRoute>
              <WorkoutSessionPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/workout/:sessionId/result"
          element={
            <ProtectedRoute>
              <WorkoutResultPage />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
