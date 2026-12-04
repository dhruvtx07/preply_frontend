import { Link } from 'react-router-dom';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import '../../features/auth/auth.form.scss';

/**
 * Centered page shell for standalone card pages (verify-email, forgot/reset
 * password, OAuth callback). Keeps a way home visible.
 */
const PageShell = ({ children }) => (
  <main className="auth-page auth-page--simple">
    <div className="auth-simple">
      <div className="auth-page__card">{children}</div>
      <Link to="/" className="auth-back">
        <ArrowBackRoundedIcon sx={{ fontSize: 15 }} aria-hidden="true" />
        <span>Back to home</span>
      </Link>
    </div>
  </main>
);

export default PageShell;
