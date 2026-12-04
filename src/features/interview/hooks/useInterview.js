import { useCallback, useEffect, useRef } from 'react';
import { useParams } from 'react-router-dom';
import interviewApi from '../../../api/interview.api';
import useInterviewStore, { isJobActive } from '../../../store/interview.store';

const downloadBlob = (blob, filename) => {
  const url = window.URL.createObjectURL(blob instanceof Blob ? blob : new Blob([blob], { type: 'application/pdf' }));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
};

const newIdempotencyKey = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return `gen-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
};

/** Inputs fingerprint - a retry only reuses the idempotency key when nothing changed. */
const submissionSignature = ({ jobDescription, selfDescription, resumeFile }) =>
  [jobDescription, selfDescription, resumeFile ? `${resumeFile.name}:${resumeFile.size}:${resumeFile.lastModified}` : ''].join('|');

export const useInterview = ({ autoFetchList = false } = {}) => {
  const loading = useInterviewStore((state) => state.loading);
  const loadingMore = useInterviewStore((state) => state.loadingMore);
  const pagination = useInterviewStore((state) => state.pagination);
  const error = useInterviewStore((state) => state.error);
  const report = useInterviewStore((state) => state.report);
  const reports = useInterviewStore((state) => state.reports);
  const pendingReports = useInterviewStore((state) => state.pendingReports);
  const activeWorkspaceJobId = useInterviewStore((state) => state.activeWorkspaceJobId);

  const clearError = useInterviewStore((state) => state.clearError);
  const setLoading = useInterviewStore((state) => state.setLoading);
  const setLoadingMore = useInterviewStore((state) => state.setLoadingMore);
  const setError = useInterviewStore((state) => state.setError);
  const setReports = useInterviewStore((state) => state.setReports);
  const setPagination = useInterviewStore((state) => state.setPagination);
  const setActiveWorkspaceJobId = useInterviewStore((state) => state.setActiveWorkspaceJobId);
  const upsertPendingReport = useInterviewStore((state) => state.upsertPendingReport);
  const backgroundCurrentJob = useInterviewStore((state) => state.backgroundCurrentJob);
  const fetchReportById = useInterviewStore((state) => state.fetchReportById);
  const markSeen = useInterviewStore((state) => state.markSeen);
  const cancelJob = useInterviewStore((state) => state.cancelJob);

  const { interviewId } = useParams();

  // Key survives a failed submission so the retry replays the original
  // backend result instead of charging quota a second time.
  const idempotencyRef = useRef({ key: null, signature: null });
  const uploadAbortRef = useRef(null);
  const pdfAbortRef = useRef(null);

  const cancelUpload = useCallback(() => {
    uploadAbortRef.current?.abort();
  }, []);

  const cancelPdfDownload = useCallback(() => {
    pdfAbortRef.current?.abort();
  }, []);

  /**
   * POST /interview?async=true — uploads inputs and returns 202 with a
   * queued/processing report row so the UI never blocks on a 60s+ AI call.
   */
  const generateReport = useCallback(async ({ jobDescription, selfDescription, resumeFile, onUploadProgress }) => {
    setError(null);
    const controller = new AbortController();
    uploadAbortRef.current = controller;
    try {
      const signature = submissionSignature({ jobDescription, selfDescription, resumeFile });
      if (!idempotencyRef.current.key || idempotencyRef.current.signature !== signature) {
        idempotencyRef.current = { key: newIdempotencyKey(), signature };
      }

      const formData = new FormData();
      formData.append('jobDescription', jobDescription);
      if (selfDescription) formData.append('selfDescription', selfDescription);
      if (resumeFile) formData.append('resume', resumeFile);

      const body = await interviewApi.generate(formData, idempotencyRef.current.key, {
        signal: controller.signal,
        onUploadProgress,
        isAsync: true,
      });

      idempotencyRef.current = { key: null, signature: null };
      const created = body.data.interviewReport;
      upsertPendingReport(created);
      if (isJobActive(created)) {
        setActiveWorkspaceJobId(created.id);
      }
      return created;
    } catch (caught) {
      if (caught?.code === 'ERR_CANCELED' || caught?.name === 'CanceledError') {
        return null;
      }
      setError(caught);
      return null;
    } finally {
      if (uploadAbortRef.current === controller) uploadAbortRef.current = null;
    }
  }, [setError, upsertPendingReport, setActiveWorkspaceJobId]);

  const getReportById = useCallback(async (id) => {
    const fetched = await fetchReportById(id);
    if (fetched && (fetched.status === 'ready' || fetched.status === 'failed') && !fetched.seenAt) {
      void markSeen(fetched.id);
    }
    return fetched;
  }, [fetchReportById, markSeen]);

  const getReports = useCallback(async ({ cursor = null } = {}) => {
    if (cursor) setLoadingMore(true);
    else setLoading(true);
    setError(null);
    try {
      const body = await interviewApi.list({ cursor });
      const items = body.data.interviewReports || [];
      setPagination(body.data.pagination || null);
      if (!cursor) {
        setReports(items);
      } else {
        setReports((prev) => {
          const seen = new Set(prev.map((item) => item.id));
          return [...prev, ...items.filter((item) => !seen.has(item.id))];
        });
      }
      return items;
    } catch (caught) {
      setError(caught);
      return [];
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [setLoading, setLoadingMore, setError, setPagination, setReports]);

  const loadMoreReports = useCallback(async () => {
    if (loading || loadingMore || !pagination?.hasMore || !pagination?.nextCursor) return [];
    return getReports({ cursor: pagination.nextCursor });
  }, [loading, loadingMore, pagination, getReports]);

  /** POST /interview/resume/pdf/:id - raw blob download (billable file_export). */
  const getResumePdf = useCallback(async (id) => {
    setLoading(true);
    setError(null);
    const controller = new AbortController();
    pdfAbortRef.current = controller;
    try {
      const response = await interviewApi.resumePdf(id, { signal: controller.signal });
      const contentType = response.headers?.['content-type'] || '';
      if (!contentType.includes('application/pdf') || !response.data?.size) {
        throw new Error('The downloaded file was not a valid PDF. Please try again.');
      }
      downloadBlob(response.data, `resume_${id}.pdf`);
      return true;
    } catch (caught) {
      if (caught?.code === 'ERR_CANCELED' || caught?.name === 'CanceledError') {
        return false;
      }
      setError(caught);
      return false;
    } finally {
      if (pdfAbortRef.current === controller) pdfAbortRef.current = null;
      setLoading(false);
    }
  }, [setLoading, setError]);

  useEffect(() => {
    if (interviewId) void getReportById(interviewId);
    else if (autoFetchList) void getReports();
  }, [interviewId, autoFetchList, getReportById, getReports]);

  const activeWorkspaceJob = activeWorkspaceJobId
    ? pendingReports.find((item) => Number(item.id) === Number(activeWorkspaceJobId))
      || reports.find((item) => Number(item.id) === Number(activeWorkspaceJobId))
      || null
    : null;

  return {
    loading,
    loadingMore,
    pagination,
    error,
    clearError,
    report,
    reports,
    pendingReports,
    activeWorkspaceJobId,
    activeWorkspaceJob,
    generateReport,
    backgroundCurrentJob,
    cancelUpload,
    cancelJob,
    markSeen,
    getReportById,
    getReports,
    loadMoreReports,
    getResumePdf,
    cancelPdfDownload,
  };
};
