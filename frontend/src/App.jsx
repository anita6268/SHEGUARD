import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useEffect, Suspense, lazy } from 'react';
import AppLayout from './layouts/AppLayout';
import AuthLayout from './layouts/AuthLayout';
import ToastContainer from './components/ToastContainer';
import Loader from './components/Loader';
import useAuthStore from './store/authStore';
import useThemeStore from './store/themeStore';

// ✅ Lazy-loaded pages — each chunk loads only when its route is visited
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const JourneyListPage = lazy(() => import('./pages/JourneyListPage'));
const CreateJourneyPage = lazy(() => import('./pages/CreateJourneyPage'));
const JourneyDetailPage = lazy(() => import('./pages/JourneyDetailPage'));
const ShieldModePage = lazy(() => import('./pages/ShieldModePage'));
const SOSPage = lazy(() => import('./pages/SOSPage'));
const GuardiansPage = lazy(() => import('./pages/GuardiansPage'));
const GuardianDashboardPage = lazy(() => import('./pages/GuardianDashboardPage'));
const SafetyMapPage = lazy(() => import('./pages/SafetyMapPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const HistoryPage = lazy(() => import('./pages/HistoryPage'));
const ResourcesPage = lazy(() => import('./pages/ResourcesPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));
const PrivacyPage = lazy(() => import('./pages/PrivacyPage'));
const NetworkErrorPage = lazy(() => import('./pages/NetworkErrorPage'));

function ProtectedRoute({ children }) {
  const token = useAuthStore((s) => s.token);
  const location = useLocation();
  if (!token) return <Navigate to="/login" state={{ from: location }} replace />;
  return children;
}

function ThemeInit() {
  const { theme, setTheme } = useThemeStore();
  useEffect(() => {
    setTheme(theme);
  }, []);
  return null;
}

export default function App() {
  return (
        <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <ThemeInit />
      <ToastContainer />
      <Suspense fallback={<Loader fullScreen label="Loading…" />}>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route
            element={
              <ProtectedRoute>
                <AppLayout />
              </ProtectedRoute>
            }
          >
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/journey" element={<JourneyListPage />} />
            <Route path="/journey/new" element={<CreateJourneyPage />} />
            <Route path="/journey/:id" element={<JourneyDetailPage />} />
            <Route path="/shield-mode" element={<ShieldModePage />} />
            <Route path="/sos" element={<SOSPage />} />
            <Route path="/guardians" element={<GuardiansPage />} />
            <Route path="/guardian-dashboard" element={<GuardianDashboardPage />} />
            <Route path="/map" element={<SafetyMapPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/history" element={<HistoryPage />} />
            <Route path="/resources" element={<ResourcesPage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/privacy" element={<PrivacyPage />} />
          </Route>

          <Route path="/network-error" element={<NetworkErrorPage />} />
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
