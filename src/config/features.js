const parseFlag = (raw, fallback = true) => {
  if (raw === undefined || raw === null || raw === '') return fallback;
  return String(raw).trim().toLowerCase() !== 'false';
};

export const BYOK_ENABLED = parseFlag(import.meta.env.VITE_BYOK_ENABLED, true);
