import { useState } from 'react';
import { Link } from 'react-router-dom';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import authApi from '../api/auth.api';
import PageShell from '../components/ui/PageShell';
import useCooldown from '../hooks/useCooldown';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const { secondsLeft, isCoolingDown, startFromResponse, startFromError } = useCooldown({
    onExpire: () => setError(null),
  });

  const sendResetEmail = async () => {
    if (!email || isCoolingDown) return;
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const body = await authApi.forgotPassword(email);
      setMessage(body.message);
      startFromResponse(body);
    } catch (caught) {
      startFromError(caught);
      setError(caught?.response?.data?.message || caught?.message || 'Unable to send reset link.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await sendResetEmail();
  };

  return (
    <PageShell><Card>
      <p className="eyebrow">Account recovery</p>
      <h1>Forgot password</h1>
      <p className="muted auth-simple__lede">Enter your email and we&apos;ll send you a reset link.</p>

      {error && (
        <Alert tone="error">
          {isCoolingDown ? `Please wait ${secondsLeft}s before requesting another reset link.` : error}
        </Alert>
      )}
      {message && <Alert tone="success">{message}</Alert>}

      <form className="form" onSubmit={handleSubmit}>
        <Input id="email" type="email" label="Email" placeholder="you@example.com"
          value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Button type="submit" block loading={loading} disabled={isCoolingDown}>
          {isCoolingDown ? `Try again in ${secondsLeft}s` : 'Send reset link'}
        </Button>
      </form>

      {message && (
        <p className="muted" style={{ fontSize: '0.85rem', textAlign: 'center', marginTop: '0.5rem' }}>
          Didn&apos;t receive the email?{' '}
          <button
            type="button"
            className="link-btn"
            onClick={sendResetEmail}
            disabled={loading || isCoolingDown || !email}
          >
            {isCoolingDown ? `Resend in ${secondsLeft}s` : (loading ? 'Sending…' : 'Resend reset link')}
          </button>
        </p>
      )}

      <p className="auth-simple__foot">
        <Link to="/login" className="inline-link">
          <ArrowBackRoundedIcon sx={{ fontSize: 15 }} aria-hidden="true" />
          <span>Back to login</span>
        </Link>
      </p>
    </Card></PageShell>
  );
};

export default ForgotPassword;
