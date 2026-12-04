import Spinner from './Spinner';

/** Fallback for lazy pages and running requests — consistent everywhere. */
const PageLoader = () => (
  <div className="center-state">
    <Spinner />
    <p className="muted">Loading…</p>
  </div>
);

export default PageLoader;
