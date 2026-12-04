import { useEffect, useState } from 'react';
import { BrowserRouter } from 'react-router-dom';
import WifiOffRoundedIcon from '@mui/icons-material/WifiOffRounded';
import buildRoutes from './components/Routes';
import Navbar from './components/layout/Navbar';
import InterviewSync from './features/interview/components/InterviewSync';
import useThemeStore from './store/theme.store';

const App = () => {
  const theme = useThemeStore((state) => state.theme);
  const [online, setOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = theme === 'dark' ? '#0b0b0d' : '#f6f6f7';
  }, [theme]);

  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  return (
    <BrowserRouter>
      <Navbar />
      {!online && (
        <div className="offline-banner" role="status">
          <WifiOffRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
          <span>You are offline. Reconnect to sync or generate new briefs.</span>
        </div>
      )}
      <InterviewSync online={online} />
      {buildRoutes()}
    </BrowserRouter>
  );
};

export default App;
