import client from './index';

export const authApi = {
  register: (payload) => client.post('/auth/register', payload),
  login: (payload) => client.post('/auth/login', payload),
  verifyEmail: (token) => client.post('/auth/verify-email', { token }),
  resendVerification: (email) => client.post('/auth/resend-verification', { email }),
  forgotPassword: (email) => client.post('/auth/forgot-password', { email }),
  resetPassword: (payload) => client.post('/auth/reset-password', payload),
  logout: () => client.post('/auth/logout'),
  me: () => client.get('/auth/me'),
  saveAiKey: (apiKey) => client.put('/auth/me/ai-key', { apiKey }),
  clearAiKey: () => client.delete('/auth/me/ai-key'),
  refresh: () => client.post('/auth/refresh'),
};

export default authApi;
