import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, Link } from 'react-router-dom';
import Card from '../components/ui/Card';
import Alert from '../components/ui/Alert';
import Spinner from '../components/ui/Spinner';
import Button from '../components/ui/Button';
import authApi from '../api/auth.api';
import PageShell from '../components/ui/PageShell';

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
    setLoading(true);
    setError(null);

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
        <p style={{ textAlign: 'center', marginTop: 'var(--space-4)' }}><Link to="/login">Back to login</Link></p>
      </Card></PageShell>
    );
  }

  if (loading) return <PageShell><Card><div className="center-state"><Spinner /><p className="muted">Verifying your email…</p></div></Card></PageShell>;

  if (error) {
    const errorMessage = error?.response?.data?.message || error?.message || 'Verification failed.';
    return (
      <PageShell><Card>
        <Alert tone="error">{errorMessage}</Alert>
        <p style={{ textAlign: 'center', marginTop: 'var(--space-4)' }}>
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
