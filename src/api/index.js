import axios from 'axios';
import { client, API_URL, unwrap } from './client';
import authStore from '../store/auth.store';

const REFRESH_URL = `${API_URL}/auth/refresh`;

/** Calls POST /auth/refresh with the httpOnly cookie, then replays the original request once. */
const tryRefresh = async (errorConfig) => {
  try {
    await axios.post(REFRESH_URL, {}, { withCredentials: true });
    return client(errorConfig); // replay original request with new cookies
  } catch (error) {
    authStore.getState().forceLogout();
    window.location.assign('/login');
    return Promise.reject(axios.isAxiosError(error) ? error : new Error('Session expired'));
  }
};

client.interceptors.response.use(
  (response) => unwrap(response),
  async (error) => {
    const config = error.config || {};
    const isAuthRoute = (config.url || '').includes('/auth/');

    if (error.response?.status === 401 && !config._retried && !isAuthRoute) {
      config._retried = true;
      return tryRefresh(config);
    }
    return Promise.reject(error);
  },
);

export default client;
