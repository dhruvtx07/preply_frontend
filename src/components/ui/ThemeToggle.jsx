import LightModeRoundedIcon from '@mui/icons-material/LightModeRounded';
import DarkModeRoundedIcon from '@mui/icons-material/DarkModeRounded';
import useThemeStore from '../../store/theme.store';

/** Theme switch — updates the persisted token on <html>. */
const ThemeToggle = ({ className = '' }) => {
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      className={`theme-toggle ${className}`.trim()}
      onClick={toggleTheme}
      aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
      aria-pressed={isDark}
      title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
    >
      {isDark ? (
        <LightModeRoundedIcon sx={{ fontSize: 18 }} aria-hidden="true" />
      ) : (
        <DarkModeRoundedIcon sx={{ fontSize: 18 }} aria-hidden="true" />
      )}
    </button>
  );
};

export default ThemeToggle;
