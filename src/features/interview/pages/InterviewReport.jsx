import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import ArrowBackRoundedIcon from '@mui/icons-material/ArrowBackRounded';
import ExpandMoreRoundedIcon from '@mui/icons-material/ExpandMoreRounded';
import DownloadRoundedIcon from '@mui/icons-material/DownloadRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import Alert from '../../../components/ui/Alert';
import Spinner from '../../../components/ui/Spinner';
import { useInterview } from '../hooks/useInterview';
import { isJobActive } from '../../../store/interview.store';
import { computeElapsedSeconds, getStageMeta } from '../stages';
import '../style/interview.scss';

const NAV_ITEMS = [
  { id: 'technical', label: 'Technical' },
  { id: 'behavioral', label: 'Behavioral' },
  { id: 'roadmap', label: 'Road map' },
];

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? 'recently'
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
};

const scoreTone = (score) => {
  if (score === null || score === undefined) return 'none';
  if (score >= 80) return 'high';
  if (score >= 60) return 'mid';
  return 'low';
};

const scoreCopy = (score) => {
  if (score === null || score === undefined) return 'This report was not scored.';
  if (score >= 80) return 'Strong alignment with the role.';
  if (score >= 60) return 'A solid base - tighten the gaps below.';
  return 'A stretch role. Let the plan do the work.';
};

const QuestionCard = ({ item, index }) => {
  const [open, setOpen] = useState(false);

  return (
    <article className={`q-card ${open ? 'q-card--open' : ''}`}>
      <button
        type="button"
        className="q-card__toggle"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
      >
        <span className="q-card__index mono">Q{String(index + 1).padStart(2, '0')}</span>
        <span className="q-card__question">{item.question}</span>
        <span className="q-card__chevron" aria-hidden="true">
          <ExpandMoreRoundedIcon sx={{ fontSize: 18 }} />
        </span>
      </button>

      {open && (
        <div className="q-card__body">
          <div className="q-card__section">
            <span className="q-card__tag q-card__tag--intention">Intention</span>
            <p>{item.intention}</p>
          </div>
          <div className="q-card__section">
            <span className="q-card__tag q-card__tag--answer">Model answer</span>
            <p>{item.answer}</p>
          </div>
        </div>
      )}
    </article>
  );
};

const RoadMapDay = ({ day }) => (
  <li className="roadmap-day">
    <span className="roadmap-day__marker" aria-hidden="true" />
    <div className="roadmap-day__body">
      <div className="roadmap-day__header">
        <span className="roadmap-day__badge mono">Day {day.day}</span>
        <h3 className="roadmap-day__focus">{day.focus}</h3>
      </div>
      <ul className="roadmap-day__tasks">
        {day.tasks.map((task, index) => (
          <li key={index}>{task}</li>
        ))}
      </ul>
    </div>
  </li>
);

const QuestionList = ({ items, emptyCopy }) => {
  if (!items?.length) return <p className="empty-state">{emptyCopy}</p>;
  return (
    <div className="q-list">
      {items.map((question, index) => (
        <QuestionCard key={index} item={question} index={index} />
      ))}
    </div>
  );
};

const Interview = () => {
  const [activeNav, setActiveNav] = useState('technical');
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const [pdfElapsed, setPdfElapsed] = useState(0);
  const [pdfSuccess, setPdfSuccess] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const {
    loading,
    error,
    clearError,
    report,
    markSeen,
    cancelJob,
    backgroundCurrentJob,
    getResumePdf,
    cancelPdfDownload,
  } = useInterview();
  const { interviewId } = useParams();

  // Ignore a report left in context from a different route while the new
  // one is loading.
  const current = report && String(report.id) === String(interviewId) ? report : null;
  const isWaiting = Boolean(current && isJobActive(current));

  useEffect(() => {
    if (!isWaiting) return undefined;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isWaiting]);

  useEffect(() => {
    if (!current || isJobActive(current) || current.seenAt) return;
    void markSeen(current.id);
  }, [current, markSeen]);

  useEffect(() => {
    if (!downloadingPdf) return undefined;
    const timer = window.setInterval(() => {
      setPdfElapsed((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [downloadingPdf]);

  const handleDownloadPdf = async () => {
    if (downloadingPdf || loading) return;
    setPdfSuccess(false);
    setPdfElapsed(0);
    setDownloadingPdf(true);
    try {
      const ok = await getResumePdf(interviewId);
      if (ok) setPdfSuccess(true);
    } finally {
      setDownloadingPdf(false);
      setPdfElapsed(0);
    }
  };

  if (loading && !current) {
    return (
      <main className="loading-screen">
        <Spinner />
        <p className="eyebrow">History</p>
        <h1>Opening your prep report…</h1>
        <p className="muted">Pulling the questions, answers, and plan together.</p>
      </main>
    );
  }

  if (!current) {
    return (
      <main className="loading-screen">
        <p className="eyebrow">History</p>
        <h1>We couldn&apos;t open that entry.</h1>
        <p className="muted">{error?.message || 'It may have been removed, or the link is incorrect.'}</p>
        <Link to="/history" className="btn btn--outline">
          <ArrowBackRoundedIcon sx={{ fontSize: 17 }} aria-hidden="true" />
          <span>Back to history</span>
        </Link>
      </main>
    );
  }

  if (isWaiting) {
    const stageMeta = getStageMeta(current.stage, current.status);
    const elapsed = computeElapsedSeconds(current.startedAt, nowMs);
    return (
      <main className="loading-screen">
        <Spinner />
        <p className="eyebrow">In progress</p>
        <h1>{current.title || 'Generating prep plan…'}</h1>
        <p className="muted">{stageMeta.label} ({elapsed}s elapsed)</p>
        <div className="report-wait-progress" aria-hidden="true">
          <span className="report-wait-progress__fill" style={{ width: `${stageMeta.percent}%` }} />
        </div>
        <div className="report-wait-actions">
          <Link to="/" className="btn btn--primary btn--sm" onClick={() => backgroundCurrentJob()}>
            <AddRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
            <span>New session (run in background)</span>
          </Link>
          <Link to="/history" className="btn btn--outline btn--sm">
            <ArrowBackRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
            <span>All history</span>
          </Link>
          <button type="button" className="btn btn--outline btn--sm" onClick={() => void cancelJob(current.id)}>
            <CloseRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
            <span>Cancel</span>
          </button>
        </div>
      </main>
    );
  }

  if (current.status === 'failed') {
    return (
      <main className="loading-screen">
        <p className="eyebrow">Generation failed</p>
        <h1>{current.title || 'Interview prep session'}</h1>
        <p className="muted">{current.errorMessage || 'We could not finish generating this report.'}</p>
        <div className="report-wait-actions">
          <Link to="/" className="btn btn--primary btn--sm">
            <AddRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
            <span>Start new session</span>
          </Link>
          <Link to="/history" className="btn btn--outline btn--sm">
            <ArrowBackRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
            <span>Back to history</span>
          </Link>
        </div>
      </main>
    );
  }

  const score = current.matchScore ?? null;
  const tone = scoreTone(score);
  const technical = current.technicalQuestions || [];
  const behavioral = current.behavioralQuestions || [];
  const gaps = current.skillGaps || [];
  const plan = current.preparationPlan || [];
  const totalQuestions = technical.length + behavioral.length;

  return (
    <main className="interview-page">
      <div className="interview-layout">
        <nav className="interview-nav" aria-label="Report sections">
          <div className="interview-nav__inner">
            <Link to="/history" className="interview-nav__back">
              <ArrowBackRoundedIcon sx={{ fontSize: 15 }} aria-hidden="true" />
              <span>All history</span>
            </Link>
            <p className="interview-nav__label mono">Sections</p>
            {NAV_ITEMS.map((item, index) => (
              <button
                key={item.id}
                type="button"
                className={`interview-nav__item ${activeNav === item.id ? 'interview-nav__item--active' : ''}`}
                aria-pressed={activeNav === item.id}
                onClick={() => setActiveNav(item.id)}
              >
                <span className="interview-nav__num mono">{String(index + 1).padStart(2, '0')}</span>
                {item.label}
              </button>
            ))}
          </div>

          <div className="interview-nav__foot">
            <button
              type="button"
              onClick={handleDownloadPdf}
              className="button secondary-button interview-download"
              disabled={downloadingPdf || loading}
            >
              <DownloadRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
              <span>{downloadingPdf ? 'Preparing PDF…' : 'Download resume PDF'}</span>
            </button>
            {downloadingPdf && (
              <button
                type="button"
                onClick={cancelPdfDownload}
                className="interview-nav__cancel"
              >
                <CloseRoundedIcon sx={{ fontSize: 14 }} aria-hidden="true" />
                <span>Cancel PDF</span>
              </button>
            )}
            {downloadingPdf ? (
              <p className="interview-nav__status" role="status" aria-live="polite">
                Rendering PDF ({pdfElapsed}s elapsed, usually 15-30s)…
              </p>
            ) : pdfSuccess ? (
              <div className="interview-nav__success" role="status">
                <span>Resume PDF downloaded.</span>
                <button
                  type="button"
                  className="interview-nav__dismiss"
                  onClick={() => setPdfSuccess(false)}
                  aria-label="Dismiss message"
                >
                  <CloseRoundedIcon sx={{ fontSize: 13 }} aria-hidden="true" />
                </button>
              </div>
            ) : (
              <p className="interview-nav__note">Uses 1 file export from your plan.</p>
            )}
          </div>
        </nav>

        <div className="interview-divider" />

        <div className="interview-content">
          {error && (
            <div className="brief-alert">
              <Alert tone="error" onClose={clearError}>
                {error.code === 'USAGE_LIMIT_EXCEEDED'
                  ? `${error.message} - check your Account page for quota reset time.`
                  : error.message}
              </Alert>
            </div>
          )}

          <header className="brief-head">
            <p className="eyebrow">Prep report</p>
            <h1>{current.title || 'Interview prep report'}</h1>
            <div className="brief-head__meta">
              <span className="mono">Prepared {formatDate(current.createdAt)}</span>
              <span>{totalQuestions} questions</span>
              <span>{plan.length}-day plan</span>
            </div>
          </header>

          {activeNav === 'technical' && (
            <section className="brief-section">
              <div className="content-header">
                <h2>Technical questions</h2>
                <span className="content-header__count">{technical.length}</span>
              </div>
              <QuestionList
                items={technical}
                emptyCopy="No technical questions came back for this report."
              />
            </section>
          )}

          {activeNav === 'behavioral' && (
            <section className="brief-section">
              <div className="content-header">
                <h2>Behavioral questions</h2>
                <span className="content-header__count">{behavioral.length}</span>
              </div>
              <QuestionList
                items={behavioral}
                emptyCopy="No behavioral questions came back for this report."
              />
            </section>
          )}

          {activeNav === 'roadmap' && (
            <section className="brief-section">
              <div className="content-header">
                <h2>Preparation road map</h2>
                <span className="content-header__count">{plan.length} days</span>
              </div>
              {plan.length ? (
                <ol className="roadmap-list">
                  {plan.map((day) => <RoadMapDay key={day.day} day={day} />)}
                </ol>
              ) : (
                <p className="empty-state">No preparation plan came back for this report.</p>
              )}
            </section>
          )}
        </div>

        <div className="interview-divider" />

        <aside className="interview-sidebar">
          <div className={`match-score match-score--${tone}`}>
            <p className="match-score__label mono">Role match</p>
            <div className="match-score__value-row">
              <span className="match-score__value">{score ?? '-'}</span>
              {score !== null && <span className="match-score__pct">%</span>}
            </div>
            <div className="match-score__bar" aria-hidden="true">
              <span style={{ width: `${Math.min(Math.max(score ?? 0, 0), 100)}%` }} />
            </div>
            <p className="match-score__sub">{scoreCopy(score)}</p>
          </div>

          <div className="sidebar-divider" />

          <div className="skill-gaps">
            <p className="skill-gaps__label mono">Skill gaps</p>
            {gaps.length ? (
              <div className="skill-gaps__list">
                {gaps.map((gap, index) => (
                  <span key={index} className={`skill-tag skill-tag--${gap.severity}`}>
                    {gap.skill}
                  </span>
                ))}
              </div>
            ) : (
              <p className="skill-gaps__empty">Nothing major flagged for this role.</p>
            )}
          </div>

          <div className="sidebar-divider" />

          <div className="sidebar-note">
            <p className="mono">How to use this</p>
            <p>Open any question to see what the interviewer is testing and a model answer to adapt.</p>
          </div>
        </aside>
      </div>
    </main>
  );
};

export default Interview;
