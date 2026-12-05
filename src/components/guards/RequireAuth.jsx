import { useEffect } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import useAuthStore from '../../store/auth.store';
import authApi from '../../api/auth.api';
import PageLoader from '../ui/PageLoader';

// React Strict Mode intentionally replays effects in development. Keep the
// session probe shared so that replayed/mounted route guards cannot consume a
// refresh-token rotation twice.
let bootstrapInFlight = null;

const bootstrapSession = () => {
  if (!bootstrapInFlight) {
    bootstrapInFlight = authApi.me().finally(() => { bootstrapInFlight = null; });
  }
  return bootstrapInFlight;
};

/**
 * On first mount verifies the session with GET /auth/me (httpOnly cookie).
 * Then either renders child routes or redirects.
 */
const useBootstrap = () => {
  const { status, startBootstrap, setUser, markGuest } = useAuthStore();

  useEffect(() => {
    if (status === 'authenticated' || status === 'guest') return undefined;
    let active = true;
    if (status === 'idle') startBootstrap();
    // Do not use persisted profile data as proof of a valid session. Cookies
    // are the source of truth, so an existing seven-day refresh session can
    // also restore a browser whose local storage was cleared.
    //
    // Strict Mode tears down and re-runs effects in development. A second
    // effect sees `bootstrapping`; it must still subscribe to the shared
    // promise, otherwise the first callback is inactive after cleanup and the
    // app stays on PageLoader forever despite a successful `/auth/me`.
    bootstrapSession()
      .then((body) => { if (active) setUser(body.data.user); })
      .catch(() => { if (active) markGuest(); });
    return () => { active = false; };
  }, [status, startBootstrap, setUser, markGuest]);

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
