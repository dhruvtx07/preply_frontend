import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import VerifiedRoundedIcon from '@mui/icons-material/VerifiedRounded';
import ScheduleRoundedIcon from '@mui/icons-material/ScheduleRounded';
import BoltRoundedIcon from '@mui/icons-material/BoltRounded';
import KeyRoundedIcon from '@mui/icons-material/KeyRounded';
import DeleteOutlineRoundedIcon from '@mui/icons-material/DeleteOutlineRounded';
import Card from '../components/ui/Card';
import Alert from '../components/ui/Alert';
import Spinner from '../components/ui/Spinner';
import usageApi from '../api/usage.api';
import authApi from '../api/auth.api';
import useAuthStore from '../store/auth.store';
import { BYOK_ENABLED } from '../config/features';
import './dashboard.scss';

const formatDate = (value) => {
  if (!value) return '-';
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '-'
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};

const formatResetTime = (iso) => {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const FEATURE_LABELS = [
  { key: 'ai_request', period: 'daily', label: 'AI requests (Daily)' },
  { key: 'ai_request', period: 'monthly', label: 'AI requests (Monthly)' },
  { key: 'file_export', period: 'monthly', label: 'Resume PDF exports (Monthly)' },
];

const Dashboard = () => {
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const [usage, setUsage] = useState(null);
  const [usageLoading, setUsageLoading] = useState(true);
  const [usageError, setUsageError] = useState(null);

  const [apiKeyInput, setApiKeyInput] = useState('');
  const [byokAction, setByokAction] = useState(null); // 'save' | 'clear' | null
  const [byokError, setByokError] = useState(null);
  const [byokSuccess, setByokSuccess] = useState(null);
  const byokBusy = Boolean(byokAction);

  useEffect(() => {
    let active = true;
    usageApi.summary()
      .then((body) => {
        if (active) setUsage(body.data);
      })
      .catch((caught) => {
        if (active) setUsageError(caught?.response?.data?.message || caught?.message || 'Unable to load usage quotas.');
      })
      .finally(() => {
        if (active) setUsageLoading(false);
      });
    return () => { active = false; };
  }, []);

  const handleSaveKey = async (event) => {
    event.preventDefault();
    if (!BYOK_ENABLED || !apiKeyInput.trim() || byokBusy) return;
    setByokAction('save');
    setByokError(null);
    try {
      const body = await authApi.saveAiKey(apiKeyInput.trim());
      setUser(body.data.user);
      setApiKeyInput('');
      setByokSuccess('Gemini API key verified and saved. AI requests will use your key and bypass plan quota.');
    } catch (caught) {
      setByokSuccess(null);
      setByokError(caught?.response?.data?.message || caught?.message || 'Could not save API key.');
    } finally {
      setByokAction(null);
    }
  };

  const handleClearKey = async () => {
    if (!BYOK_ENABLED || byokBusy) return;
    setByokAction('clear');
    setByokError(null);
    try {
      const body = await authApi.clearAiKey();
      setUser(body.data.user);
      setByokSuccess('BYOK Gemini API key removed. Using your plan quota.');
    } catch (caught) {
      setByokSuccess(null);
      setByokError(caught?.response?.data?.message || caught?.message || 'Could not remove API key.');
    } finally {
      setByokAction(null);
    }
  };

  const rows = [
    ['Email', user?.email || '-'],
    ['Name', user?.name || '-'],
    ['Sign-in method', user?.authProvider === 'google' ? 'Google' : 'Email & password'],
    ['Member since', formatDate(user?.createdAt)],
  ];

  const quotaRows = FEATURE_LABELS
    .map((item) => {
      const stats = usage?.features?.[item.key]?.[item.period];
      if (!stats) return null;
      return { ...item, ...stats };
    })
    .filter(Boolean);

  return (
    <main className="account-page">
      <header className="account-header">
        <div>
          <p className="eyebrow">Account</p>
          <h1>Profile &amp; usage limits</h1>
          <p className="account-header__lede">
            {BYOK_ENABLED
              ? 'Manage your PrepLy profile, active plan quotas, and bring-your-own Gemini key.'
              : 'Manage your PrepLy profile and active plan quotas.'}
          </p>
        </div>
        <Link to="/" className="btn btn--primary">
          <span>Open workspace</span>
          <ArrowForwardRoundedIcon sx={{ fontSize: 18 }} aria-hidden="true" />
        </Link>
      </header>

      <div className="account-grid">
        <div className="account-col">
          <Card className="account-card">
            <div className="account-card__head">
              <h2>Profile</h2>
              <span className={`badge badge--${user?.emailVerified ? 'success' : 'warning'}`}>
                {user?.emailVerified ? (
                  <VerifiedRoundedIcon sx={{ fontSize: 13 }} aria-hidden="true" />
                ) : (
                  <ScheduleRoundedIcon sx={{ fontSize: 13 }} aria-hidden="true" />
                )}
                <span>{user?.emailVerified ? 'Verified' : 'Pending verification'}</span>
              </span>
            </div>
            <dl className="account-rows">
              {rows.map(([label, value]) => (
                <div className="account-row" key={label}>
                  <dt>{label}</dt>
                  <dd>{value}</dd>
                </div>
              ))}
            </dl>
          </Card>

          {BYOK_ENABLED && (
            <Card className="account-card byok-card">
              <div className="account-card__head">
                <h2>Bring your own key (BYOK)</h2>
                <span className={`badge badge--${user?.hasByokKey ? 'success' : 'plan'}`}>
                  <KeyRoundedIcon sx={{ fontSize: 13 }} aria-hidden="true" />
                  <span>{user?.hasByokKey ? `Active (${user.byokKeyHint || 'saved'})` : 'Not configured'}</span>
                </span>
              </div>
              <div className="byok-card__body">
                <p className="byok-card__desc">
                  Add your personal Gemini API key to run unlimited prep plans and PDF exports without using your plan quota. Keys are encrypted at rest.
                </p>

                {byokError && <Alert tone="error" onClose={() => setByokError(null)}>{byokError}</Alert>}
                {byokSuccess && <Alert tone="success" onClose={() => setByokSuccess(null)}>{byokSuccess}</Alert>}

                <form className="byok-form" onSubmit={handleSaveKey}>
                  <input
                    type="password"
                    name="byok-api-key"
                    className="input"
                    placeholder={user?.hasByokKey ? 'Paste a new Gemini API key to replace' : 'Paste your Gemini API key (AIza...)'}
                    value={apiKeyInput}
                    onChange={(event) => setApiKeyInput(event.target.value)}
                    minLength={20}
                    maxLength={256}
                    autoComplete="new-password"
                    disabled={byokBusy}
                  />
                  <div className="byok-form__actions">
                    <button type="submit" className="btn btn--primary btn--sm" disabled={!apiKeyInput.trim() || byokBusy}>
                      {byokAction === 'save' ? 'Saving…' : user?.hasByokKey ? 'Update key' : 'Save key'}
                    </button>
                    {user?.hasByokKey && (
                      <button type="button" className="btn btn--outline btn--sm" onClick={handleClearKey} disabled={byokBusy}>
                        <DeleteOutlineRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
                        <span>{byokAction === 'clear' ? 'Removing…' : 'Remove key'}</span>
                      </button>
                    )}
                  </div>
                </form>
              </div>
            </Card>
          )}
        </div>

        <Card className="account-card quota-card">
          <div className="account-card__head">
            <h2>Plan &amp; quotas</h2>
            {usage?.plan?.name && (
              <span className="badge badge--plan">
                <BoltRoundedIcon sx={{ fontSize: 13 }} aria-hidden="true" />
                <span>{usage.plan.name} plan</span>
              </span>
            )}
          </div>

          <div className="quota-card__body">
            {usageLoading && (
              <div className="quota-loading">
                <Spinner />
                <span className="muted">Loading usage limits…</span>
              </div>
            )}

            {!usageLoading && usageError && (
              <Alert tone="error" onClose={() => setUsageError(null)}>{usageError}</Alert>
            )}

            {!usageLoading && !usageError && quotaRows.length === 0 && (
              <p className="muted">No active quota limits configured for your plan.</p>
            )}

            {!usageLoading && !usageError && quotaRows.map((item) => {
              const exhausted = !item.unlimited && item.remaining <= 0;
              const pct = item.unlimited || !item.limit
                ? 0
                : Math.min(100, Math.round((item.used / item.limit) * 100));
              const resetText = formatResetTime(item.resetsAt);

              return (
                <div className={`quota-item ${exhausted ? 'quota-item--exhausted' : ''}`} key={`${item.key}-${item.period}`}>
                  <div className="quota-item__top">
                    <span className="quota-item__label">{item.label}</span>
                    <span className="quota-item__counts mono">
                      {item.unlimited
                        ? `${item.used} used · Unlimited`
                        : `${item.used} / ${item.limit} used · ${item.remaining} left`}
                    </span>
                  </div>
                  {!item.unlimited && (
                    <div className="quota-item__bar" aria-hidden="true">
                      <span style={{ width: `${pct}%` }} />
                    </div>
                  )}
                  <div className="quota-item__meta">
                    {exhausted ? (
                      <span className="quota-item__exhausted">
                        Limit exhausted{resetText ? ` - resets ${resetText}` : ''}
                      </span>
                    ) : (
                      <span>{resetText ? `Resets ${resetText}` : 'No scheduled reset'}</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </main>
  );
};

export default Dashboard;
