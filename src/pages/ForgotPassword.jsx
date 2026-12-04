import { useState } from 'react';
import { Link } from 'react-router-dom';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import Card from '../components/ui/Card';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import Alert from '../components/ui/Alert';
import authApi from '../api/auth.api';
import PageShell from '../components/ui/PageShell';

const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const body = await authApi.forgotPassword(email);
      setMessage(body.message);
    } catch (caught) {
      setError(caught?.response?.data?.message || caught?.message || 'Unable to send reset link.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageShell><Card>
      <p className="eyebrow">Account recovery</p>
      <h1>Forgot password</h1>
      <p className="muted auth-simple__lede">Enter your email and we&apos;ll send you a reset link.</p>

      {error && <Alert tone="error">{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <form className="form" onSubmit={handleSubmit}>
        <Input id="email" type="email" label="Email" placeholder="you@example.com"
          value={email} onChange={(e) => setEmail(e.target.value)} required />
        <Button type="submit" block loading={loading}>Send reset link</Button>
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

export default ForgotPassword;
