import { Suspense, lazy } from 'react';
import { useTranslation } from 'react-i18next';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, ProtectedRoute, useAuth } from './auth/AuthContext';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import NavBar from './pages/NavBar';
import { ThemeToggle } from '@/components/ThemeToggle';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { Skeleton } from '@/styles/base-nova/ui-rtl/skeleton';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const ProgramsPage = lazy(() => import('./pages/ProgramsPage'));
const ProgramDetailPage = lazy(() => import('./pages/ProgramDetailPage'));
const ExplorePage = lazy(() => import('./pages/ExplorePage'));
const ExerciseLibraryPage = lazy(() => import('./pages/ExerciseLibraryPage'));
const ExerciseDetailPage = lazy(() => import('./pages/ExerciseDetailPage'));
const WorkoutSessionPage = lazy(() => import('./pages/WorkoutSessionPage'));
const WorkoutResultPage = lazy(() => import('./pages/WorkoutResultPage'));

function RouteFallback() {
  return (
    <div className="flex flex-col gap-6">
      <Skeleton className="h-9 w-full rounded-lg" />
      <Skeleton className="h-48 w-full rounded-xl" />
    </div>
  );
}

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
            <Suspense fallback={<RouteFallback />}>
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
                  path="/programs/:programId"
                  element={
                    <ProtectedRoute>
                      <ProgramDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/explore"
                  element={
                    <ProtectedRoute>
                      <ExplorePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/explore/programs/:programId"
                  element={
                    <ProtectedRoute>
                      <ProgramDetailPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/exercises"
                  element={
                    <ProtectedRoute>
                      <ExerciseLibraryPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/exercises/:exerciseId"
                  element={
                    <ProtectedRoute>
                      <ExerciseDetailPage />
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
            </Suspense>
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
