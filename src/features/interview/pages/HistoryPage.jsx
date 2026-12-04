import { useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import Alert from '../../../components/ui/Alert';
import Spinner from '../../../components/ui/Spinner';
import { useInterview } from '../hooks/useInterview';
import { isJobActive, isReportUnseen } from '../../../store/interview.store';
import { getStageMeta } from '../stages';
import '../style/home.scss';

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? '-'
    : date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
};

const scoreTone = (score) => (score >= 80 ? 'high' : score >= 60 ? 'mid' : 'low');

const HistoryPage = () => {
  const navigate = useNavigate();
  const {
    loading,
    loadingMore,
    pagination,
    error,
    clearError,
    reports,
    pendingReports,
    backgroundCurrentJob,
    loadMoreReports,
  } = useInterview({ autoFetchList: true });

  // Merge any active/unseen items that arrived via SSE so newly started
  // sessions appear immediately even before the next paginated list fetch.
  const mergedReports = useMemo(() => {
    const byId = new Map();
    for (const item of reports) byId.set(Number(item.id), item);
    for (const item of pendingReports) {
      const existing = byId.get(Number(item.id));
      byId.set(Number(item.id), existing ? { ...existing, ...item } : item);
    }
    return Array.from(byId.values()).sort((a, b) => Number(b.id) - Number(a.id));
  }, [reports, pendingReports]);

  const activeCount = mergedReports.filter(isJobActive).length;
  const unseenCount = mergedReports.filter(isReportUnseen).length;

  const wrapRef = useRef(null);
  const sentinelRef = useRef(null);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const root = wrapRef.current;
    if (!sentinel || !root || !pagination?.hasMore) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadMoreReports();
        }
      },
      { root, rootMargin: '120px' },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [pagination?.hasMore, pagination?.nextCursor, loadMoreReports]);

  const totalCount = Math.max(pagination?.total ?? 0, mergedReports.length);

  return (
    <main className="home-page home-page--history">
      <header className="compact-header">
        <div>
          <p className="eyebrow">Archive</p>
          <h1>History</h1>
          <p className="compact-header__sub">
            Review past interview prep reports, skill gaps, and tailored resumes.
          </p>
        </div>
        <Link to="/" className="btn btn--primary" onClick={() => backgroundCurrentJob()}>
          <AddRoundedIcon sx={{ fontSize: 18 }} aria-hidden="true" />
          <span>New prep session</span>
        </Link>
      </header>

      {error && (
        <div className="home-alert">
          <Alert tone="error" onClose={clearError}>{error.message}</Alert>
        </div>
      )}

      {loading && mergedReports.length === 0 ? (
        <div className="history-empty">
          <Spinner />
          <p className="muted">Loading your history…</p>
        </div>
      ) : mergedReports.length === 0 ? (
        <div className="history-empty">
          <span className="history-empty__icon" aria-hidden="true">
            <HistoryRoundedIcon sx={{ fontSize: 26 }} />
          </span>
          <h2>No history yet</h2>
          <p className="muted">Generate your first interview prep plan in the workspace.</p>
          <Link to="/" className="btn btn--primary">
            <AddRoundedIcon sx={{ fontSize: 18 }} aria-hidden="true" />
            <span>Open workspace</span>
          </Link>
        </div>
      ) : (
        <section className="recent-reports" aria-label="Saved interview reports">
          <div className="recent-reports__bar">
            <span className="mono history-count">
              Showing {mergedReports.length} of {totalCount} {totalCount === 1 ? 'entry' : 'entries'}
            </span>
            {(activeCount > 0 || unseenCount > 0) && (
              <div className="recent-reports__status">
                {activeCount > 0 && (
                  <span className="status-pill status-pill--processing">
                    <span className="status-pill__dot" aria-hidden="true" />
                    {activeCount} in progress
                  </span>
                )}
                {unseenCount > 0 && (
                  <span className="status-pill status-pill--new">
                    {unseenCount} ready to view
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="history-table-wrap history-table-wrap--page" ref={wrapRef}>
            <table className="history-table">
              <thead>
                <tr>
                  <th scope="col">Role</th>
                  <th scope="col">Date</th>
                  <th scope="col">Status / Match</th>
                  <th scope="col" className="history-table__action-col">Open</th>
                </tr>
              </thead>
              <tbody>
                {mergedReports.map((report) => {
                  const active = isJobActive(report);
                  const unseen = isReportUnseen(report);
                  const failed = report.status === 'failed';
                  const stageMeta = getStageMeta(report.stage, report.status);

                  return (
                    <tr
                      key={report.id}
                      onClick={() => navigate(`/history/${report.id}`)}
                      className={`history-table__row ${unseen ? 'history-table__row--unseen' : ''}`}
                    >
                      <td className="history-table__title">
                        <span className="history-table__title-wrap">
                          <span>{report.title || 'Untitled position'}</span>
                          {unseen && (
                            <span className="status-pill status-pill--new">New</span>
                          )}
                        </span>
                      </td>
                      <td className="history-table__date">{formatDate(report.createdAt)}</td>
                      <td>
                        {active ? (
                          <span className="status-pill status-pill--processing">
                            <span className="status-pill__dot" aria-hidden="true" />
                            {stageMeta.shortLabel}
                          </span>
                        ) : failed ? (
                          <span
                            className="status-pill status-pill--failed"
                            title={report.errorMessage || 'Generation failed'}
                          >
                            {report.errorCode === 'CANCELED' ? 'Canceled' : 'Failed'}
                          </span>
                        ) : (
                          <span className={`report-item__score report-item__score--${scoreTone(report.matchScore)}`}>
                            {report.matchScore ?? '-'}% match
                          </span>
                        )}
                      </td>
                      <td className="history-table__action-col">
                        <button
                          type="button"
                          className="history-table__btn"
                          aria-label={`Open ${report.title || 'session'}`}
                          onClick={(event) => {
                            event.stopPropagation();
                            navigate(`/history/${report.id}`);
                          }}
                        >
                          <ArrowForwardRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div ref={sentinelRef} className="history-sentinel">
              {loadingMore && (
                <div className="history-load-state">
                  <Spinner />
                  <span className="muted">Loading more…</span>
                </div>
              )}
              {!loadingMore && pagination?.hasMore && (
                <button type="button" className="btn btn--outline btn--sm" onClick={loadMoreReports}>
                  Load more
                </button>
              )}
            </div>
          </div>
        </section>
      )}
    </main>
  );
};

export default HistoryPage;
