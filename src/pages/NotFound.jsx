import { Link } from 'react-router-dom';
import SearchOffRoundedIcon from '@mui/icons-material/SearchOffRounded';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import useAuthStore from '../store/auth.store';
import './status.scss';

const NotFound = () => {
  const authed = Boolean(useAuthStore((state) => state.user));

  return (
    <main className="status-page">
      <div className="status-card">
        <span className="status-card__icon" aria-hidden="true">
          <SearchOffRoundedIcon sx={{ fontSize: 28 }} />
        </span>
        <span className="status-card__code mono">404</span>
        <h1>Page not found</h1>
        <p className="status-card__copy">
          The page you are looking for does not exist or may have been moved.
        </p>
        <div className="status-card__actions">
          <Link to="/" className="btn btn--outline">
            <ArrowBackRoundedIcon sx={{ fontSize: 17 }} aria-hidden="true" />
            <span>Back to home</span>
          </Link>
          {authed && (
            <Link to="/workspace" className="btn btn--primary">
              <span>Open history</span>
              <ArrowForwardRoundedIcon sx={{ fontSize: 17 }} aria-hidden="true" />
            </Link>
          )}
        </div>
      </div>
    </main>
  );
};

export default NotFound;
