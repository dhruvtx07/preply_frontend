import { Link } from 'react-router-dom';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import Brand from '../ui/Brand';

/**
 * Split-screen shell for sign-in and registration.
 */
const AuthLayout = ({
  panelKicker = 'Account',
  title,
  asideKicker = 'Built for focus',
  asideTitle = 'Walk into every interview prepared.',
  asideText = 'Turn any job description into a structured brief with targeted questions, model answers, and a 7-day preparation plan.',
  children,
}) => (
  <div className="auth-page auth-page--split">
    <div className="auth-shell">
      <aside className="auth-aside">
        <Brand light />
        <div className="auth-aside__body">
          <p className="eyebrow">{asideKicker}</p>
          <p className="auth-aside__title">{asideTitle}</p>
          <p>{asideText}</p>
        </div>
        <div className="auth-aside__meta">
          <span>Free starter plan</span>
          <span>Private to your account</span>
        </div>
      </aside>

      <main className="auth-panel">
        <div className="auth-panel__bar">
          <Link to="/" className="auth-back">
            <ArrowBackRoundedIcon sx={{ fontSize: 15 }} aria-hidden="true" />
            <span>Back to home</span>
          </Link>
          <span className="mono">{panelKicker}</span>
        </div>
        <div className="auth-panel__content">
          <h1>{title}</h1>
          {children}
        </div>
      </main>
    </div>
  </div>
);

export default AuthLayout;
