import { create } from 'zustand';
import interviewApi from '../api/interview.api';

const ACTIVE_STATUSES = new Set(['queued', 'processing']);
const TERMINAL_STATUSES = new Set(['ready', 'failed']);

export const isJobActive = (item) => Boolean(item && ACTIVE_STATUSES.has(item.status));
export const isReportUnseen = (item) =>
  Boolean(item && TERMINAL_STATUSES.has(item.status) && !item.seenAt && item.errorCode !== 'CANCELED');

const mergeById = (existing, incoming, { prepend = true } = {}) => {
  if (!incoming || !incoming.id) return existing;
  const idx = existing.findIndex((item) => Number(item.id) === Number(incoming.id));
  if (idx === -1) return prepend ? [incoming, ...existing] : [...existing, incoming];
  const next = existing.slice();
  next[idx] = { ...next[idx], ...incoming };
  return next;
};

const syncPendingList = (currentPending, incoming) => {
  if (!incoming || !incoming.id) return currentPending;
  const keep = isJobActive(incoming) || isReportUnseen(incoming);
  if (!keep) {
    return currentPending.filter((item) => Number(item.id) !== Number(incoming.id));
  }
  return mergeById(currentPending, incoming, { prepend: true });
};

const initialState = {
  userId: null,
  loading: false,
  loadingMore: false,
  error: null,
  report: null,
  reports: [],
  pagination: null,
  pendingReports: [],
  activeWorkspaceJobId: null,
  notifications: [],
  sseConnected: false,
};

const useInterviewStore = create((set, get) => ({
  ...initialState,

  setUserId: (userId) => {
    const prev = get().userId;
    if (prev !== userId) {
      set({ ...initialState, userId: userId || null });
    }
  },

  reset: () => set({ ...initialState }),

  setLoading: (loading) => set({ loading }),
  setLoadingMore: (loadingMore) => set({ loadingMore }),
  setError: (error) => set({ error }),
  clearError: () => set({ error: null }),
  setReport: (report) => set({ report }),
  setReports: (updater) => set((state) => ({
    reports: typeof updater === 'function' ? updater(state.reports) : updater,
  })),
  setPagination: (pagination) => set({ pagination }),
  setSseConnected: (sseConnected) => set({ sseConnected }),
  setActiveWorkspaceJobId: (activeWorkspaceJobId) => set({ activeWorkspaceJobId }),

  backgroundCurrentJob: () => set({ activeWorkspaceJobId: null }),

  dismissNotification: (notificationId) => set((state) => ({
    notifications: state.notifications.filter((n) => n.id !== notificationId),
  })),

  dismissReportNotifications: (reportId) => set((state) => ({
    notifications: state.notifications.filter((n) => Number(n.reportId) !== Number(reportId)),
  })),

  upsertPendingReport: (summary) => set((state) => ({
    reports: state.reports.length ? mergeById(state.reports, summary, { prepend: true }) : state.reports,
    pendingReports: syncPendingList(state.pendingReports, summary),
  })),

  syncPending: async () => {
    try {
      const body = await interviewApi.pending();
      const incoming = body.data?.interviewReports || [];
      set((state) => {
        const previousById = new Map(state.pendingReports.map((item) => [Number(item.id), item]));
        const nextNotifications = [...state.notifications];

        for (const item of incoming) {
          const prev = previousById.get(Number(item.id));
          const becameTerminal = prev && isJobActive(prev) && TERMINAL_STATUSES.has(item.status);
          // A completed report can be missed while the browser is offline or
          // closed. Its unseen DB state is the durable signal to surface the
          // same notification on the first sync after returning.
          const arrivedUnseen = !prev && isReportUnseen(item);
          const alreadyNotified = nextNotifications.some((n) => Number(n.reportId) === Number(item.id));
          const isWorkspaceWatched = Number(state.activeWorkspaceJobId) === Number(item.id);
          if ((becameTerminal || arrivedUnseen) && !alreadyNotified && !isWorkspaceWatched && item.errorCode !== 'CANCELED') {
            nextNotifications.unshift({
              id: `notif-${item.id}-${Date.now()}`,
              reportId: Number(item.id),
              title: item.title || 'Interview prep plan',
              status: item.status,
              matchScore: item.matchScore ?? null,
              errorMessage: item.errorMessage ?? null,
              createdAt: item.completedAt || new Date().toISOString(),
            });
          }
        }

        let nextReports = state.reports;
        if (nextReports.length) {
          for (const item of incoming) {
            nextReports = mergeById(nextReports, item, { prepend: true });
          }
        }

        return {
          pendingReports: incoming,
          reports: nextReports,
          notifications: nextNotifications.slice(0, 6),
        };
      });

      // If the currently open detail report just became ready/failed via fallback poll, refresh it.
      const current = get().report;
      if (current && isJobActive(current)) {
        const updated = incoming.find((item) => Number(item.id) === Number(current.id));
        if (!updated || !isJobActive(updated)) {
          await get().fetchReportById(current.id);
        }
      }
      return incoming;
    } catch {
      return [];
    }
  },

  applyServerUpdate: (summary) => {
    if (!summary || !summary.id) return;
    const state = get();
    const prevPending = state.pendingReports.find((item) => Number(item.id) === Number(summary.id));
    const prevList = state.reports.find((item) => Number(item.id) === Number(summary.id));
    const prev = prevPending || prevList || (Number(state.report?.id) === Number(summary.id) ? state.report : null);

    const transitionedToTerminal = (!prev || isJobActive(prev)) && TERMINAL_STATUSES.has(summary.status);
    const isWorkspaceWatched = Number(state.activeWorkspaceJobId) === Number(summary.id);

    set((curr) => {
      const nextReports = curr.reports.length
        ? mergeById(curr.reports, summary, { prepend: true })
        : curr.reports;
      const nextPending = syncPendingList(curr.pendingReports, summary);

      let nextNotifications = curr.notifications;
      if (transitionedToTerminal && !isWorkspaceWatched && summary.errorCode !== 'CANCELED') {
        const exists = nextNotifications.some((n) => Number(n.reportId) === Number(summary.id));
        if (!exists) {
          nextNotifications = [
            {
              id: `notif-${summary.id}-${Date.now()}`,
              reportId: Number(summary.id),
              title: summary.title || 'Interview prep plan',
              status: summary.status,
              matchScore: summary.matchScore ?? null,
              errorMessage: summary.errorMessage ?? null,
              createdAt: summary.completedAt || new Date().toISOString(),
            },
            ...nextNotifications,
          ].slice(0, 6);
        }
      }

      const nextReport = curr.report && Number(curr.report.id) === Number(summary.id)
        ? { ...curr.report, ...summary }
        : curr.report;

      return {
        reports: nextReports,
        pendingReports: nextPending,
        notifications: nextNotifications,
        report: nextReport,
      };
    });

    // When a report being viewed in detail finishes, fetch its full payload.
    const currentDetail = get().report;
    if (
      summary.status === 'ready'
      && currentDetail
      && Number(currentDetail.id) === Number(summary.id)
      && (!currentDetail.technicalQuestions?.length && !currentDetail.preparationPlan?.length)
    ) {
      void get().fetchReportById(summary.id);
    }
  },

  applyReportSeen: ({ id, seenAt }) => {
    const timestamp = seenAt || new Date().toISOString();
    set((state) => ({
      reports: state.reports.map((item) => (Number(item.id) === Number(id) ? { ...item, seenAt: timestamp } : item)),
      pendingReports: state.pendingReports.filter((item) => Number(item.id) !== Number(id)),
      notifications: state.notifications.filter((n) => Number(n.reportId) !== Number(id)),
      report: state.report && Number(state.report.id) === Number(id)
        ? { ...state.report, seenAt: timestamp }
        : state.report,
    }));
  },

  fetchReportById: async (id) => {
    set({ loading: true, error: null });
    try {
      const body = await interviewApi.report(id);
      const fetched = body.data.interviewReport;
      set((state) => ({
        report: fetched,
        reports: state.reports.length ? mergeById(state.reports, fetched, { prepend: false }) : state.reports,
      }));
      return fetched;
    } catch (caught) {
      set({ error: caught, report: null });
      return null;
    } finally {
      set({ loading: false });
    }
  },

  markSeen: async (id) => {
    try {
      const body = await interviewApi.markSeen(id);
      get().applyReportSeen({ id, seenAt: body.data?.seenAt });
    } catch {
      // Non-critical — local UI still clears smoothly if needed
    }
  },

  cancelJob: async (id) => {
    try {
      const body = await interviewApi.cancel(id);
      const updated = body.data?.interviewReport;
      if (updated) get().applyServerUpdate(updated);
      if (Number(get().activeWorkspaceJobId) === Number(id)) {
        set({ activeWorkspaceJobId: null });
      }
      return updated;
    } catch (caught) {
      set({ error: caught });
      return null;
    }
  },
}));

export default useInterviewStore;
