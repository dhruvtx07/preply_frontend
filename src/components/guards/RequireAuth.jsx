import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import useAuthStore from '../../store/auth.store';
import authApi from '../../api/auth.api';
import PageLoader from '../ui/PageLoader';

/**
 * On first mount verifies the session with GET /auth/me (httpOnly cookie).
 * Then either renders child routes or redirects.
 */
const useBootstrap = () => {
  const { status, startBootstrap, setUser, markGuest, user } = useAuthStore();

  useEffect(() => {
    if (status !== 'idle') return;
    startBootstrap();
    if (!user) { markGuest(); return; }
    authApi.me()
      .then((body) => setUser(body.data.user))
      .catch(() => { markGuest(); });
  }, [status, user, startBootstrap, setUser, markGuest]);

  return { status };
};

const RequireAuth = () => {
  const { status } = useBootstrap();
  if (status === 'idle' || status === 'bootstrapping') return <PageLoader />;
  return status === 'authenticated' ? <Outlet /> : <Navigate to="/login" replace />;
};

const RequireGuest = () => {
  const { status } = useBootstrap();
  if (status === 'idle' || status === 'bootstrapping') return <PageLoader />;
  // / is the workspace when authenticated — also keeps the post-login
  // transition race (store flips to authenticated while /login is still
  // mounted) harmless: both navigations land in the same place.
  return status === 'authenticated' ? <Navigate to="/" replace /> : <Outlet />;
};

const RootSwitch = ({ guest, authed }) => {
  const { status } = useBootstrap();
  if (status === 'idle' || status === 'bootstrapping') return <PageLoader />;
  return status === 'authenticated' ? authed : guest;
};

export { RequireAuth, RequireGuest, RootSwitch };
