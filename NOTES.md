# All work — Redesign Notes

## The 3 questions at 10 am

Opening the studio's **All work** screen on Friday, November 20, 2026 (`today` in `data/work-items.json`), a producer or team lead wants three answers in under 5 seconds:

1. **What is late or blocked right now?**
   In the real dataset, **10 open items are overdue** (including 1 that is both overdue and blocked, `WRD-128`, 4 days late) and **3 more are blocked** ahead of their due date. Previously, they were buried across 50 identical rows sorted by ID.
2. **What ships today, and what is waiting on the client?**
   **5 items are due today** (Fri, Nov 20) and **8 items are awaiting client review** (3 of them already overdue — including urgent `WRD-104`).
3. **Who owns what, and where does each client stand?**
   Without decoding initials from `data/people-and-clients.json`, ownership was opaque (`SD` has 12 open items, `MK` has 11, `PS` and `NV` have 8, `JT` has 7, `RM` and `AK` have 4). Clients each have 10 items, but Sunrise Foods and Bloom Skincare carry more overdue/blocked pressure than the rest.

## What changed (and why)

| Change | Action | Why |
|---|---|---|
| **Triage buckets at the top** | Added | Interactive strip (`Blocked`, `Overdue`, `Due today`, `Client review`, `Due in 3 days`, `Done`) answers Q1 & Q2 at a glance and doubles as one-click filtering. Overlap is stated honestly (e.g., `1 also overdue`, `3 overdue`). |
| **Non-overlapping Urgency grouping** | Reordered | Default view groups items in the order you act at 10 am: **Blocked → Overdue → Due today → Client review (upcoming) → Next 3 days → Later → Completed**. Nothing appears twice; totals sum to 50. |
| **Distinct status icons & colors** | Fixed | The starter used the same amber diamond for `in_progress`, `client_review`, and `blocked`. Each status now has its own shape icon and high-contrast color so status is readable without relying on color alone. |
| **Completed items** | Collapsed | The 9 `done` items (18% of the list) are kept in the same screen inside a collapsed group at the bottom so they never hide active work, while remaining one click away. |
| **Client & Brand columns** | Grouped | Merging `Client · Brand` directly beneath the title frees horizontal space so `Due` sits comfortably close to the title instead of floating across a wide screen. |
| **Relative due dates** | Added | `Nov 16` alone requires mental math. Showing **`4d late`** / **`Today`** / **`In 2d`** beside the exact date makes lateness unmistakable without reading. |
| **Owner initials & roles** | Enriched | Loaded `data/people-and-clients.json` so initials show tooltips, a compact **Team load** strip (answering Q3), sidebar filters, and full owner cards inside the item detail drawer. |
| **Duplicate titles** | Surfaced | 11 titles repeat (e.g., 5× *"YouTube thumbnails x3 for Halo Bridal"*). IDs stay visible in monospace right beside metadata, and the detail drawer lists related sibling items so nothing looks like a duplicate bug. |
| **Sidebar navigation & filters** | Wired up | `Shoots`, `Post`, `Deliveries`, all 5 clients, and all 7 team members filter the live dataset. Added search (`/`), priority/status/type/client selects, `Group by`, and `Sort` — synced to URL query params. |
| **Progressive disclosure** | Added | Clicking any row opens a slide-over detail drawer with full metadata, keyboard navigation (`←`/`→`/`Esc`), and session-only status/priority updates to test unblocking or finishing work live. |

Nothing required by the user was dropped: ID, title, client, brand, type, status, priority, owners, and due date are all preserved on every item.

## States, themes & responsiveness

- **Normal (50 items):** Real data fetched from `data/work-items.json` and `data/people-and-clients.json`.
- **Empty (0 items):** Calm empty state explaining what will appear here, plus a one-click button to return to the 50-item dataset. Filtered-empty states show the active filters and a clear action.
- **Overloaded (5× / 250 items):** Deterministic client-side expansion derived from the real 50 items, spanning overdue to upcoming weeks. Groups cap visible rows at 25 with a **Show more** toggle and **Collapse all / Expand all** controls so scanning stays fast.
- **Light & dark themes:** Warm editorial paper (light) and warm charcoal/espresso (dark), tuned for WCAG AA contrast (≥ 4.5:1), respecting `prefers-color-scheme` with a persisted toggle.
- **Laptop & phone:** Persistent sidebar on desktop collapses to an accessible slide-over drawer on tablet/phone; rows reflow into compact stacked cards on narrow screens (no cramped horizontal scrolling).

## Data fields

No changes were made to `data/work-items.json` or `data/people-and-clients.json`. All derived values (`daysDelta`, `isOverdue`, `urgencyBucket`, `scopeCategory`, and owner name/role lookups) are computed at runtime in `js/data.js`.

## How AI tools were used

I used an AI coding assistant to analyze the starter dataset distribution, scaffold the modular ES module architecture (`js/`), iterate on responsive CSS and WCAG contrast across light and dark themes, and verify rendered screenshots across laptop, tablet, and phone viewports plus the empty and 5× overloaded states.
