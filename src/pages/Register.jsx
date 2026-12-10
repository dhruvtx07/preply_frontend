import { useState } from 'react';
import { Link } from 'react-router-dom';
import authApi from '../api/auth.api';
import { API_URL } from '../api/client';
import AuthLayout from '../components/auth/AuthLayout';
import GoogleLogo from '../components/ui/GoogleLogo';
import useCooldown from '../hooks/useCooldown';
import '../features/auth/auth.form.scss';

/**
 * Registration creates a PENDING account and emails a verification link —
 * no session exists until the email is verified. Google sign-up rides the
 * same backend OAuth flow (Google accounts arrive verified).
 */
const Register = () => {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [created, setCreated] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState(null);
  const [resendError, setResendError] = useState(null);
  const { secondsLeft, isCoolingDown, startFromResponse, startFromError } = useCooldown({
    onExpire: () => setResendError(null),
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await authApi.register({ name, email, password });
      setCreated(true);
    } catch (caught) {
      const envelope = caught?.response?.data;
      setError(envelope?.message || caught?.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email || isCoolingDown) return;
    setResending(true);
    setResendMessage(null);
    setResendError(null);
    try {
      const body = await authApi.resendVerification(email);
      setResendMessage(body?.message || 'If that email needs verification, a new link has been sent.');
      startFromResponse(body);
    } catch (caught) {
      startFromError(caught);
      setResendError(caught?.response?.data?.message || caught?.message || 'Unable to resend verification email.');
    } finally {
      setResending(false);
    }
  };

  if (created) {
    return (
      <AuthLayout panelKicker="02 / Register" title="Check your inbox.">
        <p className="auth-sub">One more step before your first brief.</p>
        <div className="form-success">
          Account created. We sent a verification link to <strong>{email}</strong>.
          Verify your email to activate the account - the link expires in 24 hours.
        </div>
        {resendError && (
          <div className="form-error" role="alert">
            {isCoolingDown ? `Please wait ${secondsLeft}s before resending.` : resendError}
          </div>
        )}
        {resendMessage && (
          <div className="form-success">{resendMessage}</div>
        )}
        <p className="auth-switch">
          Didn&apos;t receive the email?{' '}
          <button
            type="button"
            className="link-btn"
            onClick={handleResend}
            disabled={resending || isCoolingDown}
          >
            {isCoolingDown ? `Resend in ${secondsLeft}s` : (resending ? 'Sending…' : 'Resend verification email')}
          </button>
        </p>
        <p className="auth-switch">
          Already verified? <Link to="/login">Sign in</Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout panelKicker="02 / Register" title="Create your account.">
      <p className="auth-sub">Start on the Free plan. No card required.</p>

      {error && (
        <div className="form-error" role="alert">{error}</div>
      )}

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="input-group">
          <label htmlFor="name">Name</label>
          <input
            onChange={(event) => setName(event.target.value)}
            type="text"
            id="name"
            name="name"
            placeholder="Your name"
            autoComplete="name"
            minLength={2}
            required
          />
        </div>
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
            placeholder="At least 8 characters"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </div>
        <button className="button primary-button auth-submit" disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>

      <div className="auth-divider"><span>or continue with</span></div>

      <a className="google-btn" href={`${API_URL}/oauth/google`}>
        <GoogleLogo />
        Continue with Google
      </a>

      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
};

export default Register;
