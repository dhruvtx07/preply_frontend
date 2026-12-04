import { useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Alert from '../components/ui/Alert';
import Spinner from '../components/ui/Spinner';
import authApi from '../api/auth.api';
import useAuthStore from '../store/auth.store';
import PageShell from '../components/ui/PageShell';

const OAuthCallback = () => {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setUser, markGuest, forceLogout } = useAuthStore();

  useEffect(() => {
    if (params.get('status') !== 'success') {
      markGuest();
      navigate('/login');
      return;
    }

    authApi.me()
      .then((body) => { setUser(body.data.user); navigate('/workspace'); })
      .catch(() => { forceLogout(); navigate('/login'); });
  }, [params, navigate, setUser, markGuest, forceLogout]);

  return (
    <PageShell><Card>
      <div className="center-state">
        <Spinner />
        <p className="muted">Finishing Google sign-in…</p>
      </div>
      {params.get('status') === 'error' && (
        <Alert tone="error">Google sign-in failed. Please try again.</Alert>
      )}
    </Card></PageShell>
  );
};

export default OAuthCallback;
