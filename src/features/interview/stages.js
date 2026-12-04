const STAGE_META = {
  queued: {
    label: 'Queued for generation…',
    shortLabel: 'Queued',
    percent: 12,
  },
  analyzing: {
    label: 'Analyzing role & your background…',
    shortLabel: 'Analyzing',
    percent: 28,
  },
  technical: {
    label: 'Generating technical questions…',
    shortLabel: 'Technical Q&A',
    percent: 48,
  },
  behavioral: {
    label: 'Generating behavioral questions…',
    shortLabel: 'Behavioral Q&A',
    percent: 66,
  },
  gaps: {
    label: 'Evaluating skill gaps…',
    shortLabel: 'Skill gaps',
    percent: 82,
  },
  plan: {
    label: 'Building your preparation roadmap…',
    shortLabel: 'Prep roadmap',
    percent: 92,
  },
  saving: {
    label: 'Finalizing & saving your report…',
    shortLabel: 'Saving',
    percent: 97,
  },
  completed: {
    label: 'Prep report ready!',
    shortLabel: 'Ready',
    percent: 100,
  },
  failed: {
    label: 'Generation failed',
    shortLabel: 'Failed',
    percent: 0,
  },
};

export const getStageMeta = (stage, status = 'processing') => {
  if (stage && STAGE_META[stage]) return STAGE_META[stage];
  if (status === 'ready') return STAGE_META.completed;
  if (status === 'failed') return STAGE_META.failed;
  return STAGE_META.analyzing;
};

export const computeElapsedSeconds = (startedAt, nowMs = Date.now()) => {
  if (!startedAt) return 0;
  const started = new Date(startedAt).getTime();
  if (Number.isNaN(started)) return 0;
  return Math.max(0, Math.floor((nowMs - started) / 1000));
};
