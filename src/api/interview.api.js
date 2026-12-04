import client from './index';

/**
 * Interview feature API. All calls ride the shared axios client (httpOnly
 * cookie auth + envelope unwrap + auto-refresh), including the resume PDF
 * download (`responseType: 'blob'` passes through `unwrap` raw).
 *
 * AI generation and PDF rendering routinely take 15–60s+, far beyond the
 * client's 15s default — these calls carry their own generous timeout.
 * Every error is normalized to { message, code, details } from the API
 * envelope so callers can react to codes like USAGE_LIMIT_EXCEEDED.
 */

// Generous ceiling for AI-backed operations (backend Node requestTimeout is 300s).
const AI_TIMEOUT_MS = 120000;

/** Raw axios errors hide the API envelope — surface { message, code, details }. */
const normalizeApiError = async (error) => {
  let envelope = error?.response?.data;
  if (typeof Blob !== 'undefined' && envelope instanceof Blob) {
    try {
      envelope = JSON.parse(await envelope.text());
    } catch {
      envelope = null;
    }
  }
  if (envelope && envelope.success === false && envelope.error) {
    const normalized = new Error(envelope.message || envelope.error.message || 'Request failed');
    normalized.code = envelope.error.code || 'UNKNOWN';
    normalized.details = envelope.error.details ?? null;
    normalized.status = error.response.status;
    return normalized;
  }
  return error; // network/timeout errors keep their axios code (e.g. ECONNABORTED)
};

const interviewApi = {
  /**
   * multipart/form-data: jobDescription, selfDescription?, resume? (pdf).
   * `idempotencyKey` (optional) lets a retry after a timeout/abort safely
   * return the original result instead of charging quota twice.
   */
  generate: async (formData, idempotencyKey, { signal, onUploadProgress, isAsync = true } = {}) => {
    try {
      return await client.post('/interview', formData, {
        params: isAsync ? { async: 'true' } : undefined,
        headers: {
          'Content-Type': 'multipart/form-data',
          ...(idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}),
        },
        timeout: isAsync ? 30000 : AI_TIMEOUT_MS,
        signal,
        onUploadProgress,
      });
    } catch (error) {
      throw await normalizeApiError(error);
    }
  },

  pending: async () => {
    try {
      return await client.get('/interview/pending');
    } catch (error) {
      throw await normalizeApiError(error);
    }
  },

  markSeen: async (interviewId) => {
    try {
      return await client.post(`/interview/report/${interviewId}/seen`);
    } catch (error) {
      throw await normalizeApiError(error);
    }
  },

  cancel: async (interviewId) => {
    try {
      return await client.post(`/interview/report/${interviewId}/cancel`);
    } catch (error) {
      throw await normalizeApiError(error);
    }
  },

  list: async ({ cursor = null } = {}) => {
    try {
      return await client.get('/interview', { params: cursor ? { cursor } : undefined });
    } catch (error) {
      throw await normalizeApiError(error);
    }
  },

  report: async (interviewId) => {
    try {
      return await client.get(`/interview/report/${interviewId}`);
    } catch (error) {
      throw await normalizeApiError(error);
    }
  },

  /** Raw PDF blob - passes through client for auto-refresh. Puppeteer rendering can be slow. */
  resumePdf: async (interviewId, { signal } = {}) => {
    try {
      return await client.post(
        `/interview/resume/pdf/${interviewId}`,
        null,
        { responseType: 'blob', timeout: AI_TIMEOUT_MS, signal },
      );
    } catch (error) {
      throw await normalizeApiError(error);
    }
  },
};

export default interviewApi;
