import axios from 'axios';
import { client, API_URL, unwrap } from './client';
import authStore from '../store/auth.store';

const REFRESH_URL = `${API_URL}/auth/refresh`;

// A cookie rotation is one-time. Concurrent 401 handlers must share it;
// otherwise the second request reuses the old cookie and resembles theft.
let refreshInFlight = null;

const redirectToLogin = () => {
  authStore.getState().forceLogout();
  if (window.location.pathname !== '/login') window.location.assign('/login');
};

/**
 * Starts at most one refresh request for all callers. Only a 401 proves the
 * refresh session is invalid; rate limits, network errors and 5xx responses
 * are transient and must not force a logout.
 */
export const refreshSession = () => {
  if (refreshInFlight) return refreshInFlight;

  const sendRefresh = () => axios.post(REFRESH_URL, {}, { withCredentials: true });
  refreshInFlight = sendRefresh()
    // Another tab may have just rotated the browser's shared cookie. Give its
    // Set-Cookie response a moment to land, then retry once with that cookie.
    .catch(async (error) => {
      if (error?.response?.status !== 409) throw error;
      await new Promise((resolve) => { window.setTimeout(resolve, 100); });
      return sendRefresh();
    })
    .catch((error) => {
      if (error?.response?.status === 401) redirectToLogin();
      throw error;
    })
    .finally(() => {
      refreshInFlight = null;
    });

  return refreshInFlight;
};

/** Refresh the session once, then replay the original request once. */
const tryRefresh = async (errorConfig) => {
  try {
    await refreshSession();
    return client(errorConfig); // replay original request with new cookies
  } catch (error) {
    return Promise.reject(axios.isAxiosError(error) ? error : new Error('Session expired'));
  }
};

client.interceptors.response.use(
  (response) => unwrap(response),
  async (error) => {
    const config = error.config || {};
    const requestUrl = config.url || '';
    const isAuthRoute = requestUrl.includes('/auth/');
    const isSessionProbe = requestUrl === '/auth/me' || requestUrl.startsWith('/auth/me?');
    const isRefreshRequest = requestUrl.includes('/auth/refresh');

    // `/auth/me` is the app-start session probe. It must be allowed through
    // the refresh path: after the short-lived access cookie expires, the
    // seven-day refresh cookie can silently renew it and this request is then
    // replayed. Other auth endpoints (for example a failed login) must not be
    // replayed, and refresh itself must never recurse.
    const canRefresh = !isRefreshRequest && (!isAuthRoute || isSessionProbe);
    if (error.response?.status === 401 && !config._retried && canRefresh) {
      config._retried = true;
      return tryRefresh(config);
    }
    return Promise.reject(error);
  },
);

export default client;
