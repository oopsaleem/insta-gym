import { useTranslation } from 'react-i18next';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, ProtectedRoute, useAuth } from './auth/AuthContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import ProgramsPage from './pages/ProgramsPage';
import WorkoutSessionPage from './pages/WorkoutSessionPage';
import WorkoutResultPage from './pages/WorkoutResultPage';
import NavBar from './pages/NavBar';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';

function LoggedOutHeader() {
  const { t } = useTranslation();
  return (
    <header className="flex w-full items-center justify-between gap-2 border-b border-border px-4 py-3">
      <span className="cn-font-heading text-sm font-medium">{t('app.name')}</span>
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <LanguageSwitcher />
      </div>
    </header>
  );
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <>
      <div className="flex min-h-screen flex-col">
        {user ? <NavBar /> : <LoggedOutHeader />}
        <main className="flex-1 pb-20 lg:pb-6">
          <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 p-4 sm:p-6">
            <Routes>
              <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
              <Route path="/register" element={user ? <Navigate to="/" replace /> : <RegisterPage />} />
              <Route path="/" element={user ? <ProtectedRoute><DashboardPage /></ProtectedRoute> : <LandingPage />} />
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
          </div>
        </main>
        <div className="hidden p-4 text-center font-mono text-xs text-muted-foreground lg:block">
          (Press <kbd>d</kbd> to toggle dark mode)
        </div>
      </div>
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
