# PrepLy Web

The PrepLy frontend is a React and Vite application for creating AI interview-prep plans, tracking long-running generation in the background, reviewing report history, and managing account, quota, and BYOK settings.

## Stack

- React 18, React Router, and Vite
- Zustand for auth and interview job state
- Axios with httpOnly-cookie authentication and automatic refresh/retry
- Material UI icons and Sass design-system styles
- Server-Sent Events (SSE) for live background-job updates

## Features

- Email/password and Google OAuth account flows
- One-time email-link verification that is safe under React Strict Mode
- Create a prep plan from a meaningful job description plus a resume PDF and/or personal background
- Field-level API validation messages beside the affected form control
- Background generation with live stages, elapsed time, cancellation, and “new session while processing” support
- Completion toasts and unread history indicators, including recovery after reload or offline time
- Interview report history, cached resume-PDF downloads, quota display, and optional personal Gemini-key management

## Prerequisites

- Node.js 18 or later
- The PrepLy backend running locally or deployed and reachable from the browser

## Quick start

```bash
cd frontend
npm install
Copy-Item .env.example .env
npm run dev
```

Vite serves the app at `http://localhost:5173` by default.

> PowerShell uses `Copy-Item`; on macOS/Linux use `cp .env.example .env`.

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `PORT` | No | Vite development server port. Defaults to `5173`. |
| `VITE_API_URL` | Yes | Backend API base URL, for example `http://localhost:4000/api/v1`. No trailing slash. |
| `VITE_APP_NAME` | No | Browser-facing app name. |
| `VITE_BYOK_ENABLED` | No | Set to `false` to hide the Bring Your Own Gemini Key UI. Defaults to enabled. |

Only variables prefixed with `VITE_` are available in browser code. Never put secrets such as Gemini API keys or JWT signing keys in this file.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server. |
| `npm run build` | Build optimized production assets into `dist/`. |
| `npm run preview` | Serve the production build locally. |
| `npm run lint` | Run ESLint. |

## Application structure

```text
src/
├── api/                         Axios client and API modules
├── components/                  Routing, guards, navigation, and shared UI
├── config/                      Public feature flags
├── features/interview/          Interview pages, hook, sync component, styles
├── pages/                       Authentication, account, and public pages
├── store/                       Zustand auth and interview state
└── styles/                      Global styles and design tokens
```

## Authentication

The browser does not store access tokens in local storage. The API issues httpOnly cookies; Axios sends credentials with requests. If an authenticated non-auth request receives `401`, the client calls `/auth/refresh` once and replays the original request. If refresh fails, it returns to sign-in.

## Background generation and SSE

Submitting a report uses `POST /interview?async=true`, so the page does not wait for Gemini to finish. `InterviewSync` opens an authenticated `EventSource` connection to `/interview/events` and updates Zustand state as the job progresses.

If SSE is unavailable or the device reconnects, the app polls/synchronizes `GET /interview/pending` while work is active. That endpoint also returns unseen ready or failed reports so completion notifications are not lost after a reload.

## Production deployment notes

- Set `VITE_API_URL` to the public HTTPS API URL at build time.
- Configure the backend `CORS_ORIGIN` to the exact frontend origin and allow credentialed requests.
- Serve the SPA with a history fallback so direct URLs such as `/history/:interviewId` load the app.
- Do not cache API responses containing session information; static Vite assets can be cached normally.
