import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { RequireAuth, RequireGuest, RootSwitch } from './guards/RequireAuth';
import PageLoader from './ui/PageLoader';

/* Every page is lazy-loaded -> smaller initial bundle, faster first paint. */
const Login = lazy(() => import('../pages/Login'));
const Register = lazy(() => import('../pages/Register'));
const VerifyEmail = lazy(() => import('../pages/VerifyEmail'));
const ForgotPassword = lazy(() => import('../pages/ForgotPassword'));
const ResetPassword = lazy(() => import('../pages/ResetPassword'));
const Dashboard = lazy(() => import('../pages/Dashboard'));
const OAuthCallback = lazy(() => import('../pages/OAuthCallback'));
const Home = lazy(() => import('../pages/Home'));
const InterviewHome = lazy(() => import('../features/interview/pages/InterviewHome'));
const HistoryPage = lazy(() => import('../features/interview/pages/HistoryPage'));
const InterviewReport = lazy(() => import('../features/interview/pages/InterviewReport'));
const NotFound = lazy(() => import('../pages/NotFound'));
const Offline = lazy(() => import('../pages/Offline'));

const buildRoutes = () => (
  <Suspense fallback={<PageLoader />}>
    <Routes>
      <Route path="/" element={<RootSwitch guest={<Home />} authed={<InterviewHome />} />} />

      {/* Guests only */}
      <Route element={<RequireGuest />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
      </Route>

      {/* Public (token in URL) */}
      <Route path="/verify-email" element={<VerifyEmail />} />

      {/* Session handling */}
      <Route path="/oauth/callback" element={<OAuthCallback />} />
      <Route path="/offline" element={<Offline />} />

      {/* Authenticated only */}
      <Route element={<RequireAuth />}>
        <Route path="/account" element={<Dashboard />} />
        <Route path="/workspace" element={<InterviewHome />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/history/:interviewId" element={<InterviewReport />} />
        <Route path="/dashboard" element={<Navigate to="/account" replace />} />
        <Route path="/interview" element={<Navigate to="/" replace />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  </Suspense>
);

export default buildRoutes;
