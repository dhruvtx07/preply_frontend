import { useEffect, useRef, useState } from 'react';
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom';
import MenuRoundedIcon from '@mui/icons-material/MenuRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import LogoutRoundedIcon from '@mui/icons-material/LogoutRounded';
import Brand from '../ui/Brand';
import ThemeToggle from '../ui/ThemeToggle';
import useAuthStore from '../../store/auth.store';
import useInterviewStore, { isJobActive, isReportUnseen } from '../../store/interview.store';
import authApi from '../../api/auth.api';

const navClass = ({ isActive }) => `navbar__link ${isActive ? 'navbar__link--active' : ''}`;
const drawerClass = ({ isActive }) => `navbar__drawer-link ${isActive ? 'navbar__drawer-link--active' : ''}`;

const Navbar = () => {
  const { user, forceLogout } = useAuthStore();
  const pendingReports = useInterviewStore((state) => state.pendingReports);
  const navigate = useNavigate();
  const { hash } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const logoutInFlight = useRef(false);

  const authed = Boolean(user);
  const activeCount = pendingReports.filter(isJobActive).length;
  const unseenCount = pendingReports.filter(isReportUnseen).length;

  const historyBadge = unseenCount > 0 ? (
    <span className="nav-badge nav-badge--ready" title={`${unseenCount} updated prep plan(s)`}>
      {unseenCount}
    </span>
  ) : activeCount > 0 ? (
    <span className="nav-badge nav-badge--active" title={`${activeCount} generating in background`}>
      <span className="nav-badge__dot" aria-hidden="true" />
      {activeCount}
    </span>
  ) : null;

  useEffect(() => {
    if (!hash) return;
    const target = document.getElementById(hash.slice(1));
    if (target) target.scrollIntoView({ behavior: 'smooth' });
  }, [hash]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeMenu = () => setMenuOpen(false);
    const onKeyDown = (event) => { if (event.key === 'Escape') closeMenu(); };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('popstate', closeMenu);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('popstate', closeMenu);
    };
  }, [menuOpen]);

  const logout = async () => {
    if (logoutInFlight.current) return;
    logoutInFlight.current = true;
    setMenuOpen(false);
    try { await authApi.logout(); } finally { forceLogout(); navigate('/login'); }
  };

  const initial = user?.name?.charAt(0)?.toUpperCase() || 'U';

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <Brand to="/" onClick={() => setMenuOpen(false)} />

        <nav className="navbar__links" aria-label={authed ? 'App' : 'Primary'}>
          {authed ? (
            <>
              <NavLink to="/" end className={navClass}>Workspace</NavLink>
              <NavLink to="/history" className={navClass}>
                <span>History</span>
                {historyBadge}
              </NavLink>
              <NavLink to="/account" className={navClass}>Account</NavLink>
            </>
          ) : (
            <>
              <Link to="/#how" className="navbar__link">How it works</Link>
              <Link to="/#inside" className="navbar__link">What&apos;s inside</Link>
              <Link to="/#sample" className="navbar__link">A sample</Link>
            </>
          )}
        </nav>

        <div className="navbar__user">
          <ThemeToggle />
          {authed ? (
            <>
              <Link
                to="/account"
                className="avatar"
                title={user?.email || 'Your account'}
                aria-label="Your account"
                onClick={() => setMenuOpen(false)}
              >
                {user?.avatarUrl ? <img src={user.avatarUrl} alt={user.name} /> : initial}
              </Link>
              <button type="button" className="navbar__logout" onClick={logout}>
                <LogoutRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
                <span>Log out</span>
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="navbar__link navbar__guest-signin" onClick={() => setMenuOpen(false)}>
                Sign in
              </Link>
              <Link to="/register" className="btn btn--primary btn--sm" onClick={() => setMenuOpen(false)}>
                Create account
              </Link>
            </>
          )}
          <button
            type="button"
            className="navbar__toggle"
            aria-expanded={menuOpen}
            aria-controls="app-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((value) => !value)}
          >
            {menuOpen ? (
              <CloseRoundedIcon sx={{ fontSize: 20 }} aria-hidden="true" />
            ) : (
              <MenuRoundedIcon sx={{ fontSize: 20 }} aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      <div id="app-menu" className={`navbar__drawer ${menuOpen ? 'navbar__drawer--open' : ''}`}>
        <nav className="container navbar__drawer-inner" aria-label="Mobile">
          {authed ? (
            <>
              <NavLink to="/" end className={drawerClass} onClick={() => setMenuOpen(false)}>Workspace</NavLink>
              <NavLink to="/history" className={drawerClass} onClick={() => setMenuOpen(false)}>
                <span>History</span>
                {historyBadge}
              </NavLink>
              <NavLink to="/account" className={drawerClass} onClick={() => setMenuOpen(false)}>Account</NavLink>
              <button type="button" className="navbar__drawer-logout" onClick={logout}>Log out</button>
            </>
          ) : (
            <>
              <Link to="/#how" className="navbar__drawer-link" onClick={() => setMenuOpen(false)}>How it works</Link>
              <Link to="/#inside" className="navbar__drawer-link" onClick={() => setMenuOpen(false)}>What&apos;s inside</Link>
              <Link to="/#sample" className="navbar__drawer-link" onClick={() => setMenuOpen(false)}>A sample</Link>
              <NavLink to="/login" className={drawerClass} onClick={() => setMenuOpen(false)}>Sign in</NavLink>
              <NavLink to="/register" className={drawerClass} onClick={() => setMenuOpen(false)}>Create account</NavLink>
            </>
          )}
        </nav>
      </div>
    </header>
  );
};

export default Navbar;
