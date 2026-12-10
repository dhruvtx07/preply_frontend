import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import Card from '../components/ui/Card';
import Alert from '../components/ui/Alert';
import Spinner from '../components/ui/Spinner';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';
import authApi from '../api/auth.api';
import PageShell from '../components/ui/PageShell';
import useCooldown from '../hooks/useCooldown';

// React Strict Mode deliberately mounts, unmounts, and remounts components in
// development. Keep one request per token outside the component so those two
// mounts share the same request instead of consuming a one-time link twice.
const verificationRequests = new Map();

const verifyOnce = (token) => {
  const existing = verificationRequests.get(token);
  if (existing) return existing;

  const request = authApi.verifyEmail(token);
  verificationRequests.set(token, request);
  // A transient failure must remain retryable after a reload. Successful
  // requests stay cached while this page bundle is loaded to avoid duplicates.
  request.catch(() => verificationRequests.delete(token));
  return request;
};

const ResendVerificationSection = () => {
  const [email, setEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState(null);
  const [resendError, setResendError] = useState(null);
  const { secondsLeft, isCoolingDown, startFromResponse, startFromError } = useCooldown({
    onExpire: () => setResendError(null),
  });

  const handleResend = async (e) => {
    e.preventDefault();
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

  return (
    <div style={{ marginTop: 'var(--space-4)', paddingTop: 'var(--space-4)', borderTop: '1px solid var(--color-border)' }}>
      <p className="muted" style={{ fontSize: '0.85rem', marginBottom: '0.6rem' }}>
        Need a new verification link?
      </p>
      {resendError && (
        <Alert tone="error">
          {isCoolingDown ? `Please wait ${secondsLeft}s before resending.` : resendError}
        </Alert>
      )}
      {resendMessage && <Alert tone="success">{resendMessage}</Alert>}
      <form className="form" onSubmit={handleResend}>
        <Input
          id="resend-email"
          type="email"
          label="Email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <Button type="submit" variant="secondary" block loading={resending} disabled={isCoolingDown}>
          {isCoolingDown ? `Resend email in ${secondsLeft}s` : 'Resend verification email'}
        </Button>
      </form>
    </div>
  );
};

const VerifyEmail = () => {
  const [params] = useSearchParams();
  const token = params.get('token');
  const navigate = useNavigate();
  const [loading, setLoading] = useState(Boolean(token));
  const [error, setError] = useState(null);
  const [verified, setVerified] = useState(false);

  useEffect(() => {
    if (!token) return undefined;

    let cancelled = false;

    verifyOnce(token)
      .then(() => {
        if (!cancelled) setVerified(true);
      })
      .catch((caught) => {
        if (!cancelled) setError(caught);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => { cancelled = true; };
  }, [token]);

  if (!token) {
    return (
      <PageShell><Card>
        <Alert tone="error">Missing verification token.</Alert>
        <ResendVerificationSection />
        <p className="auth-simple__foot"><Link to="/login">Back to login</Link></p>
      </Card></PageShell>
    );
  }

  if (loading) return <PageShell><Card><div className="center-state"><Spinner /><p className="muted">Verifying your email…</p></div></Card></PageShell>;

  if (error) {
    const errorMessage = error?.response?.data?.message || error?.message || 'Verification failed.';
    return (
      <PageShell><Card>
        <Alert tone="error">{errorMessage}</Alert>
        <ResendVerificationSection />
        <p className="auth-simple__foot">
          <Link to="/login">Back to login</Link> · <Link to="/register">Register again</Link>
        </p>
      </Card></PageShell>
    );
  }

  if (verified) return (
    <PageShell><Card>
      <Alert tone="success">Email verified successfully. You are now signed in.</Alert>
      <p style={{ textAlign: 'center', marginTop: 'var(--space-4)' }}>
        <Button block onClick={() => navigate('/')}>Continue to PrepLy</Button>
      </p>
    </Card></PageShell>
  );

  return null;
};

export default VerifyEmail;
