import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import authApi from '../api/auth.api';
import PageShell from '../components/ui/PageShell';

const ResetPassword = () => {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [password, setPassword] = useState('');
  const [error, setError] = useState(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await authApi.resetPassword({ token, password });
      setDone(true);
    } catch (caught) {
      setError(caught?.response?.data?.message || caught?.message || 'Unable to reset password.');
    } finally {
      setLoading(false);
    }
  };

  if (!token) {
    return (
      <PageShell><Card>
        <p className="eyebrow">Password reset</p>
        <h1>This link is incomplete.</h1>
        <Alert tone="error">Missing reset token. Use the link from your email.</Alert>
        <p className="auth-simple__foot">
          <Link to="/forgot-password">Request a new link</Link> · <Link to="/login">Back to login</Link>
        </p>
      </Card></PageShell>
    );
  }

  if (done) {
    return (
      <PageShell><Card>
        <p className="eyebrow">Password reset</p>
        <h1>Password updated.</h1>
        <Alert tone="success">You can now log in with your new password.</Alert>
        <p className="auth-simple__foot"><Link to="/login">Go to login</Link></p>
      </Card></PageShell>
    );
  }

  return (
    <PageShell><Card>
      <p className="eyebrow">Password reset</p>
      <h1>Choose a new password</h1>
      <p className="muted auth-simple__lede">Pick something you haven&apos;t used before.</p>
      {error && <Alert tone="error">{error}</Alert>}
      <form className="form" onSubmit={handleSubmit}>
        <Input id="password" type="password" label="New password" hint="At least 8 characters"
          value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Button type="submit" block loading={loading}>Update password</Button>
      </form>
      <p className="auth-simple__foot">
        <Link to="/login" className="inline-link">
          <ArrowBackRoundedIcon sx={{ fontSize: 15 }} aria-hidden="true" />
          <span>Back to login</span>
        </Link>
      </p>
    </Card></PageShell>
  );
};

export default ResetPassword;
