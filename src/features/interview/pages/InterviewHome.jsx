import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CloudUploadRoundedIcon from '@mui/icons-material/CloudUploadRounded';
import DescriptionRoundedIcon from '@mui/icons-material/DescriptionRounded';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import AutoAwesomeRoundedIcon from '@mui/icons-material/AutoAwesomeRounded';
import CloseRoundedIcon from '@mui/icons-material/CloseRounded';
import HistoryRoundedIcon from '@mui/icons-material/HistoryRounded';
import KeyRoundedIcon from '@mui/icons-material/KeyRounded';
import AddRoundedIcon from '@mui/icons-material/AddRounded';
import Alert from '../../../components/ui/Alert';
import Spinner from '../../../components/ui/Spinner';
import { useInterview } from '../hooks/useInterview';
import useAuthStore from '../../../store/auth.store';
import useInterviewStore, { isJobActive } from '../../../store/interview.store';
import { BYOK_ENABLED } from '../../../config/features';
import { computeElapsedSeconds, getStageMeta } from '../stages';
import '../style/home.scss';

const MAX_RESUME_BYTES = 5 * 1024 * 1024;
const ACCEPTED_PDF_TYPES = ['application/pdf', 'application/x-pdf'];

const fieldLabels = {
  jobDescription: 'Job description',
  selfDescription: 'Your description',
  resume: 'Resume',
};

const getFieldErrors = (details) => {
  const entries = Array.isArray(details) ? details : details?.field ? [details] : [];
  return entries.reduce((errors, { field, message }) => {
    if (field && message) errors[field] = message;
    return errors;
  }, {});
};

const formatBytes = (bytes) => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const Home = () => {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const {
    error,
    clearError,
    pendingReports,
    activeWorkspaceJobId,
    activeWorkspaceJob,
    generateReport,
    backgroundCurrentJob,
    cancelUpload,
    cancelJob,
  } = useInterview();

  const [jobDescription, setJobDescription] = useState('');
  const [selfDescription, setSelfDescription] = useState('');
  const [resumeFile, setResumeFile] = useState(null);
  const [fileError, setFileError] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const resumeInputRef = useRef();
  const fieldErrors = getFieldErrors(error?.details);
  const jobDescriptionError = fieldErrors.jobDescription;
  const selfDescriptionError = fieldErrors.selfDescription;
  const resumeError = fieldErrors.resume;
  const validationSummary = Object.entries(fieldErrors)
    .map(([field, message]) => `${fieldLabels[field] || field}: ${message}`)
    .join(' ');

  const isWaitingOnActiveJob = Boolean(activeWorkspaceJob && isJobActive(activeWorkspaceJob));
  const backgroundJobs = pendingReports.filter(
    (item) => isJobActive(item) && Number(item.id) !== Number(activeWorkspaceJobId),
  );
  const generating = submitting || isWaitingOnActiveJob;

  useEffect(() => {
    if (!generating && backgroundJobs.length === 0) return undefined;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [generating, backgroundJobs.length]);

  useEffect(() => {
    if (!activeWorkspaceJob) return;
    if (activeWorkspaceJob.status === 'ready') {
      useInterviewStore.getState().setActiveWorkspaceJobId(null);
      navigate(`/history/${activeWorkspaceJob.id}`);
    } else if (activeWorkspaceJob.status === 'failed') {
      useInterviewStore.getState().setActiveWorkspaceJobId(null);
      if (activeWorkspaceJob.errorCode !== 'CANCELED') {
        const err = new Error(activeWorkspaceJob.errorMessage || 'Generation failed. Please try again.');
        err.code = activeWorkspaceJob.errorCode || 'AI_GENERATION_FAILED';
        useInterviewStore.getState().setError(err);
      }
    }
  }, [activeWorkspaceJob, navigate]);

  const resetForm = () => {
    setJobDescription('');
    setSelfDescription('');
    setResumeFile(null);
    setFileError(null);
    setUploadProgress(0);
    if (resumeInputRef.current) resumeInputRef.current.value = '';
  };

  const pickResume = (file) => {
    if (!file || generating) return;
    const hasPdfExt = /\.pdf$/i.test(file.name || '');
    const hasValidMime = !file.type || ACCEPTED_PDF_TYPES.includes(file.type);
    if (!hasPdfExt || !hasValidMime) {
      setFileError('Unsupported file type. Only PDF (.pdf) files are accepted.');
      if (resumeInputRef.current) resumeInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_RESUME_BYTES) {
      setFileError('That PDF exceeds the 5 MB limit. Please upload a smaller file.');
      if (resumeInputRef.current) resumeInputRef.current.value = '';
      return;
    }
    setFileError(null);
    setResumeFile(file);
  };

  const clearResume = () => {
    if (generating) return;
    setResumeFile(null);
    setFileError(null);
    setUploadProgress(0);
    if (resumeInputRef.current) resumeInputRef.current.value = '';
  };

  const canGenerate = Boolean(jobDescription.trim()) && Boolean(resumeFile || selfDescription.trim());

  const handleGenerateReport = async () => {
    if (!canGenerate || generating) return;
    setSubmitting(true);
    setUploadProgress(0);
    setNowMs(Date.now());
    try {
      const created = await generateReport({
        jobDescription,
        selfDescription,
        resumeFile,
        onUploadProgress: (event) => {
          if (!event.total) return;
          const pct = Math.min(100, Math.round((event.loaded * 100) / event.total));
          setUploadProgress(pct);
        },
      });
      if (created && created.status === 'ready') {
        navigate(`/history/${created.id}`);
      }
    } finally {
      setSubmitting(false);
      setUploadProgress(0);
    }
  };

  const handleNewSessionInBackground = () => {
    backgroundCurrentJob();
    resetForm();
    clearError();
  };

  const handleCancelActive = () => {
    if (submitting) {
      cancelUpload();
      return;
    }
    if (activeWorkspaceJob) {
      void cancelJob(activeWorkspaceJob.id);
    }
  };

  const isUploadingFile = submitting && Boolean(resumeFile) && uploadProgress > 0 && uploadProgress < 100;
  const stageMeta = isUploadingFile
    ? { label: `Uploading resume (${uploadProgress}%)…`, percent: Math.max(8, uploadProgress) }
    : submitting
      ? { label: 'Submitting prep session…', percent: 10 }
      : getStageMeta(activeWorkspaceJob?.stage, activeWorkspaceJob?.status);
  const elapsedSeconds = computeElapsedSeconds(activeWorkspaceJob?.startedAt, nowMs);

  return (
    <main className="home-page">
      <header className="compact-header">
        <div>
          <p className="eyebrow">Workspace</p>
          <h1>Create a prep plan</h1>
          <p className="compact-header__sub">
            Add a job description and your resume or background to generate a tailored interview plan.
          </p>
        </div>
        <Link to="/history" className="btn btn--outline">
          <HistoryRoundedIcon sx={{ fontSize: 18 }} aria-hidden="true" />
          <span>View history</span>
        </Link>
      </header>

      {backgroundJobs.length > 0 && (
        <section className="bg-jobs-bar" aria-label="In-progress background sessions">
          {backgroundJobs.map((job) => {
            const jobStage = getStageMeta(job.stage, job.status);
            const jobElapsed = computeElapsedSeconds(job.startedAt, nowMs);
            return (
              <div key={job.id} className="bg-jobs-bar__item">
                <div className="bg-jobs-bar__info">
                  <span className="bg-jobs-bar__dot" aria-hidden="true" />
                  <span className="bg-jobs-bar__title">{job.title || 'Interview prep session'}</span>
                  <span className="bg-jobs-bar__stage mono">
                    {jobStage.shortLabel} · {jobElapsed}s
                  </span>
                </div>
                <div className="bg-jobs-bar__actions">
                  <Link to={`/history/${job.id}`} className="bg-jobs-bar__link">
                    View status
                  </Link>
                  <button
                    type="button"
                    className="bg-jobs-bar__cancel"
                    onClick={() => void cancelJob(job.id)}
                    aria-label={`Cancel ${job.title || 'session'}`}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            );
          })}
        </section>
      )}

      {error && (
        <div className="home-alert">
          <Alert tone="error" onClose={clearError}>
            {validationSummary || (error.code === 'ECONNABORTED'
              ? 'The request timed out while waiting for the AI response. Pressing Generate again with the same details safely returns the original result without a double charge.'
              : (error.code === 'ERR_NETWORK' || /network/i.test(error.message || ''))
                ? 'Network error - check your connection and try again.'
                : error.message)}
            {!validationSummary && error.code === 'PROGRESSIVE_THROTTLE_ACTIVE' && error.details?.retryAfterSeconds
              ? ` - try again in ${error.details.retryAfterSeconds}s.`
              : ''}
            {!validationSummary && error.code === 'USAGE_LIMIT_EXCEEDED' ? ' - check your Account page for quota reset time.' : ''}
          </Alert>
        </div>
      )}

      <section
        className={`interview-card ${generating ? 'interview-card--locked' : ''}`}
        aria-label="Generate an interview prep plan"
        aria-busy={generating}
      >
        <div className="interview-card__top">
          <span className="mono">New session</span>
          <span className="mono">PrepLy Studio</span>
        </div>

        <div className="interview-card__body-wrap">
          <div className="interview-card__body">
            <div className="panel panel--left">
              <div className="panel__header">
                <span className="panel__number mono">01</span>
                <h2>The role</h2>
                <span className="badge badge--required">Required</span>
              </div>
              <p className="panel__hint">Paste the job description including responsibilities and requirements.</p>
              <textarea
                onChange={(event) => {
                  setJobDescription(event.target.value);
                  if (jobDescriptionError) clearError();
                }}
                className={`panel__textarea ${jobDescriptionError ? 'panel__textarea--error' : ''}`}
                id="jobDescription"
                name="jobDescription"
                aria-label="Job description"
                aria-invalid={Boolean(jobDescriptionError)}
                aria-describedby={jobDescriptionError ? 'jobDescription-error' : undefined}
                placeholder="Senior Frontend Engineer at a product company. You will own the web app end to end, work in React and TypeScript, and lead performance and accessibility work..."
                maxLength={20000}
                value={jobDescription}
                disabled={generating}
              />
              {jobDescriptionError && <p id="jobDescription-error" className="field-error" role="alert">{jobDescriptionError}</p>}
              <div className="char-counter">{jobDescription.length} / 20000</div>
            </div>

            <div className="panel-divider" />

            <div className="panel panel--right">
              <div className="panel__header">
                <span className="panel__number mono">02</span>
                <h2>You</h2>
                <span className="panel__optional mono">Resume or description</span>
              </div>

              <div className="upload-section">
                <div className="section-label-row">
                  <label className="section-label" htmlFor="resume">
                    Resume
                    <span className="badge badge--best">Best results</span>
                  </label>
                  <span className="info-tip">
                    <button
                      type="button"
                      className="info-tip__btn"
                      aria-label="Accepted resume file format: PDF (.pdf) up to 5 MB"
                    >
                      <InfoOutlinedIcon sx={{ fontSize: 15 }} aria-hidden="true" />
                    </button>
                    <span className="info-tip__bubble" role="tooltip">
                      Accepted format: PDF (.pdf) only, up to 5 MB
                    </span>
                  </span>
                </div>

                <div className="dropzone-wrap">
                  <label
                    className={`dropzone ${dragging ? 'dropzone--active' : ''} ${resumeFile ? 'dropzone--filled' : ''} ${fileError || resumeError ? 'dropzone--error' : ''} ${generating ? 'dropzone--disabled' : ''}`}
                    htmlFor="resume"
                    onDragOver={(event) => {
                      if (generating) return;
                      event.preventDefault();
                      setDragging(true);
                    }}
                    onDragLeave={() => setDragging(false)}
                    onDrop={(event) => {
                      if (generating) return;
                      event.preventDefault();
                      setDragging(false);
                      pickResume(event.dataTransfer.files?.[0]);
                    }}
                  >
                    <span className="dropzone__icon">
                      {resumeFile ? (
                        <DescriptionRoundedIcon sx={{ fontSize: 24 }} aria-hidden="true" />
                      ) : (
                        <CloudUploadRoundedIcon sx={{ fontSize: 24 }} aria-hidden="true" />
                      )}
                    </span>
                    <p className="dropzone__title">{resumeFile ? resumeFile.name : 'Drop a PDF here, or choose a file'}</p>
                    <p className="dropzone__subtitle">
                      {resumeFile
                        ? `${formatBytes(resumeFile.size)} · Ready to attach. Click to replace.`
                        : 'PDF (.pdf) only · 5 MB max'}
                    </p>
                    <input
                      ref={resumeInputRef}
                      hidden
                      type="file"
                      id="resume"
                      name="resume"
                      accept="application/pdf,.pdf"
                      disabled={generating}
                      onChange={(event) => pickResume(event.target.files?.[0])}
                    />
                  </label>

                  {resumeFile && !generating && (
                    <button
                      type="button"
                      className="dropzone__clear"
                      onClick={clearResume}
                      aria-label="Remove uploaded PDF"
                      title="Remove uploaded PDF"
                    >
                      <CloseRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
                    </button>
                  )}
                </div>

                {(fileError || resumeError) && (
                  <div className="upload-error">
                    <Alert tone="error" onClose={() => {
                      setFileError(null);
                      if (resumeError) clearError();
                    }}>
                      {fileError || resumeError}
                    </Alert>
                  </div>
                )}

                {isUploadingFile && (
                  <div className="upload-progress" aria-live="polite">
                    <div className="upload-progress__head">
                      <span>Uploading {resumeFile.name}… {uploadProgress}%</span>
                    </div>
                    <div className="upload-progress__track">
                      <span className="upload-progress__fill" style={{ width: `${Math.max(8, uploadProgress)}%` }} />
                    </div>
                  </div>
                )}
              </div>

              <div className="or-divider"><span>or describe yourself</span></div>

              <div className="self-description">
                <label className="section-label" htmlFor="selfDescription">In your own words</label>
                <textarea
                  onChange={(event) => {
                    setSelfDescription(event.target.value);
                    if (selfDescriptionError) clearError();
                  }}
                  id="selfDescription"
                  name="selfDescription"
                  className={`panel__textarea panel__textarea--short ${selfDescriptionError ? 'panel__textarea--error' : ''}`}
                  aria-invalid={Boolean(selfDescriptionError)}
                  aria-describedby={selfDescriptionError ? 'selfDescription-error' : undefined}
                  placeholder="Six years of frontend experience, mostly React and TypeScript. Led a design-system migration and improved Core Web Vitals across a large app..."
                  maxLength={10000}
                  value={selfDescription}
                  disabled={generating}
                />
                {selfDescriptionError && <p id="selfDescription-error" className="field-error" role="alert">{selfDescriptionError}</p>}
              </div>

              <p className="info-box">
                <InfoOutlinedIcon className="info-box__icon" sx={{ fontSize: 16 }} aria-hidden="true" />
                <span>A resume or a short description is required. Providing both gives the strongest results.</span>
              </p>
            </div>
          </div>

          {generating && (
            <div className="generation-overlay" role="status" aria-live="polite">
              <div className="generation-overlay__card">
                <Spinner />
                <h3>{stageMeta.label}</h3>
                <div className="generation-progress" aria-hidden="true">
                  <span
                    className="generation-progress__fill"
                    style={{ width: `${stageMeta.percent}%` }}
                  />
                </div>
                <p className="generation-overlay__sub">
                  {isWaitingOnActiveJob
                    ? `Elapsed: ${elapsedSeconds}s · Generation time varies with the role and resume. You can wait here or keep it running in the background while starting a new session.`
                    : 'Sending your details to start background generation…'}
                </p>
                <div className="generation-overlay__actions">
                  {isWaitingOnActiveJob && (
                    <button
                      type="button"
                      className="btn btn--primary btn--sm"
                      onClick={handleNewSessionInBackground}
                    >
                      <AddRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
                      <span>New session (run in background)</span>
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn--outline btn--sm"
                    onClick={handleCancelActive}
                  >
                    <CloseRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
                    <span>{submitting ? 'Cancel upload' : 'Cancel generation'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="interview-card__footer">
          <div className="footer-info">
            {BYOK_ENABLED && user?.hasByokKey ? (
              <>
                <span className="mono footer-byok">
                  <KeyRoundedIcon sx={{ fontSize: 13 }} aria-hidden="true" />
                  BYOK active
                </span>
                <span>Using your own Gemini API key (plan quota bypassed)</span>
              </>
            ) : (
              <>
                <span className="mono">Quota</span>
                <span>Uses 1 AI request from your plan</span>
              </>
            )}
          </div>
          <div className="footer-actions">
            {generating && (
              <button
                type="button"
                onClick={handleCancelActive}
                className="btn btn--outline"
              >
                <CloseRoundedIcon sx={{ fontSize: 16 }} aria-hidden="true" />
                <span>Cancel</span>
              </button>
            )}
            <button
              onClick={handleGenerateReport}
              className="generate-btn"
              disabled={!canGenerate || generating}
            >
              <AutoAwesomeRoundedIcon sx={{ fontSize: 17 }} aria-hidden="true" />
              <span>{generating ? 'Generating…' : 'Generate prep plan'}</span>
              <ArrowForwardRoundedIcon sx={{ fontSize: 17 }} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </main>
  );
};

export default Home;
