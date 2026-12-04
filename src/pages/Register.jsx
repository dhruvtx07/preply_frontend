import { useState } from 'react';
import { Link } from 'react-router-dom';
import authApi from '../api/auth.api';
import { API_URL } from '../api/client';
import AuthLayout from '../components/auth/AuthLayout';
import GoogleLogo from '../components/ui/GoogleLogo';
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

  if (created) {
    return (
      <AuthLayout panelKicker="02 / Register" title="Check your inbox.">
        <p className="auth-sub">One more step before your first brief.</p>
        <div className="form-success">
          Account created. We sent a verification link to <strong>{email}</strong>.
          Verify your email to activate the account - the link expires in 24 hours.
        </div>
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
