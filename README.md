# Enrollment Review Workbench

A single-page application for operations specialists to review, inspect, and decide on enrollment submissions that need human attention.

## Requirements

- Node.js 18 or newer
- npm 9 or newer

## Setup

```bash
# Install dependencies
npm install
```

## Running the app

The app requires both the mock API server and the Vite dev server to run.

```bash
# Starts the mock API (port 4000) and the Vite dev server (port 5173) concurrently
npm run dev
```

Then open [http://localhost:5173](http://localhost:5173) in your browser.

If port 4000 is taken, you can override it:

```bash
PORT=4100 npm run dev
```

> **Note:** If you prefer to run them separately, use two terminals:
> ```bash
> # Terminal 1 – mock API
> node mock-api.js
>
> # Terminal 2 – frontend
> npx vite
> ```

## Running tests

```bash
npm test
```

Watch mode (reruns on file changes):

```bash
npm run test:watch
```

## Building for production

```bash
npm run build
```

The output goes to `dist/`. Serve it with any static file server (the mock API still needs to run separately).

## Resetting the mock API state

The mock server mutates state in memory. To reset all submissions back to their initial state without restarting:

```bash
curl -X POST http://localhost:4000/api/reset
```

## Project structure

```
├── mock-api.js          # Dependency-free mock API server (Node 18+)
├── mock-data.json       # Seed data for the mock API
├── src/
│   ├── App.tsx          # Root layout and global state
│   ├── App.css          # All styles (no external CSS framework)
│   ├── api/client.ts    # Typed fetch wrappers + ApiError class
│   ├── hooks/           # useSubmissions, useSubmissionDetail, useDecision, useDebounce
│   ├── components/      # QueueFilters, QueueTable, QueueRow, DetailPanel, ReviewActions, badges
│   ├── types/           # Shared TypeScript types
│   ├── utils/format.ts  # Formatting helpers + label maps
│   └── __tests__/       # Vitest + React Testing Library tests
├── DECISIONS.md
└── README.md
```
