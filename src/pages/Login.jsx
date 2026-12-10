import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/auth.store';
import authApi from '../api/auth.api';
import { API_URL } from '../api/client';
import AuthLayout from '../components/auth/AuthLayout';
import GoogleLogo from '../components/ui/GoogleLogo';
import useCooldown from '../hooks/useCooldown';
import '../features/auth/auth.form.scss';

/**
 * Sign-in: email/password plus the backend Google OAuth flow. Unverified
 * accounts get an inline resend action; everything else shows the API's
 * own message.
 */
const Login = () => {
  const navigate = useNavigate();
  const setUser = useAuthStore((state) => state.setUser);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [resent, setResent] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendError, setResendError] = useState(null);
  const { secondsLeft, isCoolingDown, startFromResponse, startFromError } = useCooldown({
    onExpire: () => setResendError(null),
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResent(false);
    setResendError(null);
    try {
      const body = await authApi.login({ email, password });
      setUser(body.data.user);
      navigate('/workspace');
    } catch (caught) {
      const envelope = caught?.response?.data;
      setError({
        message: envelope?.message || caught?.message || 'Login failed. Please try again.',
        code: envelope?.error?.code || null,
      });
    } finally {
      setLoading(false);
    }
  };

  const resendVerification = async () => {
    if (!email || isCoolingDown) return;
    setResending(true);
    setResendError(null);
    try {
      const body = await authApi.resendVerification(email);
      setResent(true);
      startFromResponse(body);
    } catch (caught) {
      setResent(false);
      startFromError(caught);
      setResendError(caught?.response?.data?.message || caught?.message || 'Unable to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  return (
    <AuthLayout panelKicker="01 / Sign in" title="Sign in to your briefs.">
      <p className="auth-sub">Use the email you signed up with, or continue with Google.</p>

      {error && (
        <div className="form-error" role="alert">
          {error.message}
          {error.code === 'EMAIL_NOT_VERIFIED' && (
            <>
              {' '}
              <button
                type="button"
                className="link-btn"
                onClick={resendVerification}
                disabled={resending || isCoolingDown}
              >
                {isCoolingDown
                  ? `Resend in ${secondsLeft}s`
                  : (resending ? 'Sending…' : 'Resend verification email')}
              </button>
            </>
          )}
          {error.code === 'EMAIL_NOT_VERIFIED' && resent && ' A new verification link has been sent.'}
          {error.code === 'EMAIL_NOT_VERIFIED' && resendError && (
            <>
              {' '}
              {isCoolingDown ? `Please wait ${secondsLeft}s before resending.` : resendError}
            </>
          )}
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="input-group">
          <label htmlFor="email">Email</label>
          <input
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            id="email"
            name="email"
            placeholder="you@example.com"
            autoComplete="email"
            required
          />
        </div>
        <div className="input-group">
          <label htmlFor="password">Password</label>
          <input
            onChange={(event) => setPassword(event.target.value)}
            type="password"
            id="password"
            name="password"
            placeholder="Your password"
            autoComplete="current-password"
            required
          />
        </div>
        <Link to="/forgot-password" className="forgot-link">Forgot password?</Link>
        <button className="button primary-button auth-submit" disabled={loading}>
          {loading ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div className="auth-divider"><span>or continue with</span></div>

      <a className="google-btn" href={`${API_URL}/oauth/google`}>
        <GoogleLogo />
        Continue with Google
      </a>

      <p className="auth-switch">
        New here? <Link to="/register">Create an account</Link>
      </p>
    </AuthLayout>
  );
};

export default Login;
