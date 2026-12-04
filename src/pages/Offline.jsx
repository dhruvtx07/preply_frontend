import { useState } from 'react';
import { Link } from 'react-router-dom';
import WifiOffRoundedIcon from '@mui/icons-material/WifiOffRounded';
import RefreshRoundedIcon from '@mui/icons-material/RefreshRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import './status.scss';

const Offline = () => {
  const [checking, setChecking] = useState(false);

  const retry = () => {
    setChecking(true);
    if (navigator.onLine) {
      window.location.reload();
    } else {
      setTimeout(() => setChecking(false), 600);
    }
  };

  return (
    <main className="status-page">
      <div className="status-card">
        <span className="status-card__icon status-card__icon--warning" aria-hidden="true">
          <WifiOffRoundedIcon sx={{ fontSize: 28 }} />
        </span>
        <span className="status-card__code mono">Offline</span>
        <h1>You are offline</h1>
        <p className="status-card__copy">
          Check your internet connection and try again. Your saved briefs will be ready once you reconnect.
        </p>
        <div className="status-card__actions">
          <button type="button" className="btn btn--primary" onClick={retry} disabled={checking}>
            <RefreshRoundedIcon sx={{ fontSize: 17 }} aria-hidden="true" />
            <span>{checking ? 'Checking…' : 'Try again'}</span>
          </button>
          <Link to="/" className="btn btn--outline">
            <ArrowBackRoundedIcon sx={{ fontSize: 17 }} aria-hidden="true" />
            <span>Back to home</span>
          </Link>
        </div>
      </div>
    </main>
  );
};

export default Offline;
