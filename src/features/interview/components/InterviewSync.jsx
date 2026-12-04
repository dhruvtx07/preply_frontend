import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import CheckCircleOutlineRoundedIcon from '@mui/icons-material/CheckCircleOutlineRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import { API_URL } from '../../../api/client';
import useAuthStore from '../../../store/auth.store';
import useInterviewStore, { isJobActive } from '../../../store/interview.store';

const RECONNECT_DELAYS_MS = [2000, 4000, 8000, 15000];
const FALLBACK_POLL_MS = 4000;

const parseEventData = (raw) => {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

/**
 * Keeps the Zustand interview store synchronized with backend SSE pings
 * (`GET /interview/events`) while authenticated, with automatic JWT cookie
 * refresh on reconnect and global toast notifications when background runs finish.
 */
const InterviewSync = ({ online = true }) => {
  const navigate = useNavigate();
  const userId = useAuthStore((state) => state.user?.id || null);

  const notifications = useInterviewStore((state) => state.notifications);
  const sseConnected = useInterviewStore((state) => state.sseConnected);
  const hasActiveJobs = useInterviewStore((state) => state.pendingReports.some(isJobActive));
  const dismissNotification = useInterviewStore((state) => state.dismissNotification);

  useEffect(() => {
    const store = useInterviewStore.getState();
    store.setUserId(userId);
    if (!userId) store.reset();
  }, [userId]);

  useEffect(() => {
    if (!userId || !online || typeof EventSource === 'undefined') {
      useInterviewStore.getState().setSseConnected(false);
      return undefined;
    }

    let closed = false;
    let source = null;
    let retryTimer = null;
    let attempt = 0;

    const connect = () => {
      if (closed) return;
      source = new EventSource(`${API_URL}/interview/events`, { withCredentials: true });

      source.addEventListener('connected', () => {
        attempt = 0;
        const store = useInterviewStore.getState();
        store.setSseConnected(true);
        void store.syncPending();
      });

      source.addEventListener('report_update', (event) => {
        const payload = parseEventData(event.data);
        if (payload?.interviewReport) {
          useInterviewStore.getState().applyServerUpdate(payload.interviewReport);
        }
      });

      source.addEventListener('report_seen', (event) => {
        const payload = parseEventData(event.data);
        if (payload?.id) {
          useInterviewStore.getState().applyReportSeen(payload);
        }
      });

      source.onerror = async () => {
        if (source) {
          source.close();
          source = null;
        }
        useInterviewStore.getState().setSseConnected(false);
        if (closed) return;

        // Access cookies expire every 15m; try a silent cookie refresh before
        // reopening EventSource (EventSource bypasses Axios interceptors).
        try {
          await axios.post(`${API_URL}/auth/refresh`, {}, { withCredentials: true });
        } catch (err) {
          const status = err?.response?.status;
          if (status === 401 || status === 403) {
            return; // Session ended — auth guard will redirect on next navigation.
          }
        }

        if (closed) return;
        const delay = RECONNECT_DELAYS_MS[Math.min(attempt, RECONNECT_DELAYS_MS.length - 1)];
        attempt += 1;
        retryTimer = window.setTimeout(connect, delay);
      };
    };

    void useInterviewStore.getState().syncPending();
    connect();

    return () => {
      closed = true;
      if (retryTimer) window.clearTimeout(retryTimer);
      if (source) source.close();
      useInterviewStore.getState().setSseConnected(false);
    };
  }, [userId, online]);

  // Safety net: if SSE is temporarily down while jobs are actively processing,
  // poll /interview/pending every few seconds until SSE reconnects or jobs finish.
  useEffect(() => {
    if (!userId || !online || sseConnected || !hasActiveJobs) return undefined;
    const timer = window.setInterval(() => {
      void useInterviewStore.getState().syncPending();
    }, FALLBACK_POLL_MS);
    return () => window.clearInterval(timer);
  }, [userId, online, sseConnected, hasActiveJobs]);

  if (!userId || notifications.length === 0) return null;

  return (
    <aside className="interview-toast-stack" aria-live="polite" aria-label="Prep plan updates">
      {notifications.map((item) => {
        const isReady = item.status === 'ready';
        return (
          <div
            key={item.id}
            className={`interview-toast ${isReady ? 'interview-toast--ready' : 'interview-toast--failed'}`}
            role="status"
          >
            <span className="interview-toast__icon" aria-hidden="true">
              {isReady ? (
                <CheckCircleOutlineRoundedIcon sx={{ fontSize: 19 }} />
              ) : (
                <ErrorOutlineRoundedIcon sx={{ fontSize: 19 }} />
              )}
            </span>
            <div className="interview-toast__content">
              <p className="interview-toast__eyebrow mono">
                {isReady ? 'Prep plan ready' : 'Generation failed'}
              </p>
              <p className="interview-toast__title">{item.title}</p>
              {!isReady && item.errorMessage && (
                <p className="interview-toast__detail">{item.errorMessage}</p>
              )}
              <div className="interview-toast__actions">
                <button
                  type="button"
                  className="interview-toast__open"
                  onClick={() => {
                    dismissNotification(item.id);
                    navigate(isReady ? `/history/${item.reportId}` : '/history');
                  }}
                >
                  <span>{isReady ? 'Open report' : 'Check history'}</span>
                  <ArrowForwardRoundedIcon sx={{ fontSize: 14 }} aria-hidden="true" />
                </button>
              </div>
            </div>
            <button
              type="button"
              className="interview-toast__close"
              aria-label="Dismiss notification"
              onClick={() => dismissNotification(item.id)}
            >
              <CloseRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </aside>
  );
};

export default InterviewSync;
