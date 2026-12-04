import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api/v1';

/** Single axios instance used everywhere — cookies ride along automatically. */
const client = axios.create({
  baseURL: API_URL,
  withCredentials: true,
  timeout: 15000,
});

const unwrap = (response) => {
  const body = response.data;
  if (response.config?.responseType === 'blob' || body instanceof Blob) {
    return response;
  }
  if (!body.success) {
    const error = new Error(body.message || 'Request failed');
    error.code = body.error?.code || 'UNKNOWN';
    error.details = body.error?.details || null;
    error.status = response.status;
    throw error;
  }
  return body; // full envelope { success, message, data, meta }
};

export { client, API_URL, unwrap };
