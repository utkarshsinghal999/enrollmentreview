# Decisions

## 1. Product and UX decisions

**What I optimized for:** Speed of review. An operations specialist working through dozens of submissions each day needs to move fast — open a record, understand why it needs attention, make a call, move on. I kept the queue visible while inspecting a record so the specialist never loses their place.

**Layout choice:** A split-pane layout — queue on the left, detail panel on the right — felt more natural than a modal for this workflow. It lets the specialist see surrounding context (other pending items, priority ordering) without switching views. On screens narrower than 900px the detail panel takes the full width, which is still usable but clearly deprioritizes narrow-screen use since ops workstations tend to be wide.

**Default sort:** `priority_desc` with a submitted-time tiebreaker. High-urgency items should surface first; among equal-priority items, older submissions come first to prevent stale records from being buried. That combination is what an experienced ops person would reach for if sorting manually.

**Review reasons and signals:** I kept these distinct. The `reviewReason` is the coarse category (one word to say what went wrong), while `reviewSignals` are the specific evidence with field names and messages. The detail panel leads with signals — that's why the submission is here — in a colored block so they're hard to miss. A reviewer should be able to understand the problem within two seconds of opening a record.

**Which requirements needed interpretation:**

- *"Inspect a submission without navigating away"* — I interpreted this as a side panel rather than a modal. A modal would require dismissing it to compare submissions. The side panel keeps the queue scannable.
- *"Make missing, conflicting, or potentially important information easy to identify"* — I used three mechanisms: (1) `—` with italic style for null/missing fields, (2) `value--warning` class for TERMINATED employment status and termination dates, (3) the review signals block for anything the API explicitly flags.
- *"Useful default ordering"* — I chose priority-then-time rather than pure recency because the assignment context (reviewing flagged items) makes urgency more relevant than submission time.

**Assumptions:**

- The employer group filter uses the known group IDs from the seed data. In production this would come from a groups endpoint. I noted this in `format.ts` with a comment.
- I treat `coverageAmountCents: 0` as a valid but suspicious value (not as null), because the mock data explicitly flags it as `ZERO_COVERAGE` — a zero election is different from a missing one.
- Submissions with status `AWAITING_DOCUMENTS` are shown in the queue and can be decided. The API does not restrict this and an ops specialist may need to act on them.

---

## 2. Technical approach

**State ownership:**

- *Server state* (submissions list, detail, mutation results) lives in TanStack Query. It handles caching, background revalidation, and mutation lifecycle so I don't have to build that myself.
- *UI state* (selected ID, live search text, filter values, announcement text) lives in `App.tsx` with plain `useState`. It's shallow enough that lifting it all to the root is clearer than a context or store.
- *Derived display state* (debounced query, `hasFilters` boolean) is computed inline at render time.

**Why TanStack Query:** The mock server has variable latency, intentional failures, and requires cache invalidation after a decision. React Query handles all three cleanly — `placeholderData` keeps the previous list visible during refetches, `onError` in the mutation lets me sync the cache on a 409 conflict, and `invalidateQueries` after a successful decision triggers a list refetch in one line. The alternative (hand-rolled fetch + useEffect) would be longer and harder to reason about.

**No other runtime dependencies were added.** Everything else (badges, layout, forms) is straightforward enough that a small CSS file and a few focused components cover it.

**Search debouncing:** I debounce the query field at 350 ms. The mock API intentionally responds slower for short queries (up to 950 ms for a one-character search) to simulate out-of-order responses. Using the debounced value as part of the React Query `queryKey` means React Query automatically handles stale responses — a new query key cancels the pending fetch and issues a fresh one.

---

## 3. Reliability and edge cases

**Failure modes accounted for:**

- *Network errors / 5xx on list:* Error state with a "Try again" button that calls `refetch()`.
- *5xx on decision (retryable):* The `TEMPORARILY_UNAVAILABLE` code from the API maps to a specific error message with a retry button inline in the form. The retry resubmits the same mutation.
- *409 ALREADY_DECIDED:* The API returns the current record in the body. I sync the detail cache with that record so the panel immediately shows the decided state, then invalidate the list.
- *409 REVIEW_CONFLICT:* Same as above — cache is synced, list is invalidated, and the user sees a message explaining what happened.
- *Null fields throughout:* The API contract allows null on `applicant.name`, `applicant.email`, `coverageAmountCents`, `submittedAt`, `group`, `employee.address`, `employee.phone`, `employee.dateOfBirth`, `election.tobaccoUse`, and others. Every display path guards against null explicitly rather than relying on fallback coercion.
- *`coverageAmountCents` in cents:* An outlier value in the seed data is `99999999900` (≈ $1 billion). The `formatCurrency` function uses `Intl.NumberFormat` which handles large numbers correctly; nothing in the UI assumes a maximum.
- *Date-only strings:* `"2026-11-03"` parses in UTC but `formatDate` detects the date-only pattern and adds a noon offset to avoid timezone-crossing display bugs.

**Deliberately left out:**

- Pagination. The mock data has 37 records — a manageable list. Adding virtual scrolling or server-side pagination would add meaningful complexity with no current benefit.
- Optimistic updates. The API has variable latency and simulated failures; committing a speculative state before confirmation would risk showing incorrect data.
- Websocket/polling for live queue updates. Out of scope per the task.
- Authentication. Out of scope per the task.

---

## 4. Accessibility

- **Semantic structure:** The page uses `<header>`, `<main>`, and `<aside>` landmarks. The queue is a real `<table>` with `<th scope="col">` headers. Review signals are a `<ul>` with an `aria-label`. The decision form uses `<fieldset>` and `<legend>` for the radio group.
- **Live regions:** A `role="status" aria-live="assertive"` region announces decision outcomes ("Alex Morgan has been approved.") for screen reader users. Filter counts update in a `aria-live="polite"` region. The note character count uses `aria-live="polite"` so over-limit feedback is announced.
- **Focus management:** When a detail panel opens, focus moves to the close button. Pressing Escape closes the panel and returns focus to the previously selected row (located by `data-id` attribute). When the decision form selects "Return for correction," `requestAnimationFrame` shifts focus to the note textarea.
- **Keyboard navigation:** All interactive elements are reachable by Tab. Queue rows are `tabIndex={0}` and respond to Enter and Space to open the detail panel. `:focus-visible` outlines are preserved; we never suppress them globally.
- **Not relying on color alone:** Priority levels use both a color and a text label ("Urgent", "High", etc.). Status badges have text labels. Review signal severities have both a colored background and a text label. Missing fields use italic text and an em dash.
- **Form validation:** The note textarea has `aria-invalid`, `aria-required`, and `aria-describedby` pointing to either the error message or the hint. Errors appear immediately below the field as a role="alert" when fired by form submission.

---

## 5. AI usage

I used GitHub Copilot (Claude Sonnet 4.6) as the primary tool throughout this build. Specific contributions:

- **Scaffolding:** Initial component structure, hook signatures, and type definitions were drafted by the model then reviewed and adjusted. Several null-handling paths in `DetailPanel` were added by me after reviewing what the model produced — the model correctly formatted non-null fields but did not initially surface null employee address as a special case.
- **CSS:** The model generated a first pass of the stylesheet. I revised the badge color palette (it initially used only hue-based cues with no text differentiation), adjusted the split-pane layout behavior at breakpoints, and corrected the `select` dropdown arrow CSS which was initially SVG-encoded incorrectly.
- **Tests:** The model suggested test scenarios; I wrote the actual assertions and added the 409 conflict test after noticing the model had not covered it. The retry test was written by me from scratch because the model's first version did not properly thread the MSW handler through two attempts.
- **`decisions.md`:** Written by me. The model offered to draft it; I declined because this document is meant to reflect my own reasoning.

Everything in the repository is code I can explain and stand behind.

---

## 6. If I had another day

- **Virtualised list:** With thousands of records (as the task describes), the current DOM-rendered table would get slow. I would add a virtualised row renderer (e.g., TanStack Virtual) before anything else.
- **Groups endpoint:** The group filter currently uses a hard-coded list derived from the seed data. In a real app this would be a `GET /api/groups` call with its own React Query hook, so new groups appear automatically.
- **Keyboard shortcut to advance:** An experienced ops user reviewing 50 records a day would benefit from a `j/k` shortcut to move through the queue without leaving the keyboard. Easy to add but needs careful focus choreography.
- **Unsaved-change guard:** If a user selects a decision type and then clicks a different row without submitting, the form state is silently discarded. A small confirmation ("You have an unsaved decision — discard it?") would prevent accidental loss.
- **Automated a11y testing:** I validated focus behavior and live regions manually. Adding `axe-core` via `@testing-library/jest-dom` or `vitest-axe` would catch regressions automatically.
- **Error boundary:** The app currently has no React error boundary. An uncaught render error from an unexpected data shape would white-screen the entire app. A boundary with a fallback UI and a reset button would be a quick defensive improvement.
