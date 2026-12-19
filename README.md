# Frontend assignment: "What do I do first?"

**Live demo:** https://abhishekxxch.github.io/internship-part-1/  
**Detailed notes:** [NOTES.md](NOTES.md)

Use the **50 / Empty / 5×** toggle in the header (or mobile drawer) to switch between the normal dataset, empty state, and 5× overloaded state (250 items). Use the theme toggle to switch between warm paper (light) and warm espresso (dark).

## The 3 questions at 10 am

Opening **All work** on Friday, November 20, 2026 (`today` in `data/work-items.json`), a producer or team lead most wants these three answers in under 5 seconds:

1. **What is late or blocked right now?**
   In the real dataset, **10 open items are overdue** (including 1 that is both overdue and blocked, `WRD-128`, 4 days late) and **3 more are blocked** ahead of their due date. Previously, they were buried across 50 identical rows sorted by ID.
2. **What ships today, and what is waiting on the client?**
   **5 items are due today** (Fri, Nov 20) and **8 items are awaiting client review** (3 of them already overdue, including urgent `WRD-104`).
3. **Who owns what, and where does each client stand?**
   Without decoding initials from `data/people-and-clients.json`, ownership was opaque (`SD` has 12 open items, `MK` has 11, `PS` and `NV` have 8, `JT` has 7, `RM` and `AK` have 4). Each client has 10 items, with Sunrise Foods and Bloom Skincare carrying the most late/blocked pressure.

## What I removed, grouped, moved — and why

### Removed (visual noise, not data)
- **Identical amber diamond icon for active statuses** — Replaced with distinct SVG shapes + colors (`Blocked`, `Client review`, `In progress`, `To do`, `Done`) so status is scannable without reading words or relying on color alone.
- **Dead sidebar links (`Admin`, `Hiring`)** — Removed unimplemented internal links so every link in the sidebar performs a real filter against the live dataset.
- **Full-width separate `Client` and `Brand` columns & `Production` eyebrow** — Removed redundant horizontal sprawl and the eyebrow label above `<h1>` so titles, statuses, and due dates stay close together and scannable on laptop widths.
- **Visual emphasis on `Normal` and `Low` priority** — Quieted routine priorities so `Urgent` and `High` items pop immediately.
- **Zero data dropped:** Every item keeps its `id`, `title`, `client`, `brand`, `type`, `status`, `priority`, `owners`, and `due` date.

### Grouped
- **Non-overlapping `Urgency` buckets (default view)** — Items are grouped in the order you act at 10 am: **Blocked → Overdue → Due today → Waiting on client (upcoming) → Next 3 days → Later → Completed**. Totals add up cleanly to 50 with no duplicated rows; overlaps are noted explicitly (e.g., `1 also overdue`, `3 overdue`).
- **`Client · Brand` under the item title** — Merged into a single metadata line alongside the monospace `ID` (`WRD-128 · Bloom Skincare · Bloom Men`) so duplicate titles (like the 5× *"YouTube thumbnails x3 for Halo Bridal"*) remain easy to tell apart while freeing two full columns.
- **Completed items (`9 done`)** — Grouped into a **Completed** section at the bottom, collapsed by default so finished work never hides active jobs while staying one click away.
- **Overloaded groups (5× / 250 items)** — Capped at 25 visible rows per group with `Show more` / `Show all` and `Expand all` / `Collapse all` controls so scanning stays fast.

### Moved (and added to support the 3 questions)
- **Blocked & overdue items moved to the top** — Replaced the flat `WRD-101`–`WRD-150` order so urgent work is the first thing visible on load, paired with relative due labels (`4d late`, `Today`, `In 2d`) beside the exact date.
- **Interactive triage summary strip placed above the list** — Counts for `Overdue`, `Blocked`, `Due today`, `Client review`, `Next 3 days`, and `Completed` answer Q1 & Q2 instantly and act as one-click filters.
- **Team load strip & sidebar counts** — Loaded `data/people-and-clients.json` to move ownership into a scannable horizontal strip (sorted busiest/most-late first) and wired sidebar links (`Shoots`, `Post`, `Deliveries`, all 5 clients, all 7 team members) with live open/alert counts.
- **Secondary details moved behind a click** — Clicking any row opens a slide-over detail drawer (`←`/`→`/`Esc`) with full owner names/roles, exact ISO dates, a **Same-title items** switcher for duplicates, copy ID, and session-only status/priority edits.
- **Filtering & controls** — Added search (`/` shortcut), `Client`/`Status`/`Priority`/`Type` filters, `Group by` (`Urgency`, `Client`, `Owner`, `Flat`), and `Sort`, all synced to the URL.
- **States, themes & responsive layout** — Added **Normal (50)**, **Empty (0)**, and **5× Overloaded (250)** toggles; warm paper (light) and warm espresso (dark) themes meeting WCAG AA contrast; and stacked mobile card-rows with a slide-over navigation drawer on phone screens.

### How AI tools were used
I used an AI coding assistant to analyze the starter dataset distribution, scaffold the modular ES module architecture (`js/`), iterate on responsive CSS and WCAG contrast across light and dark themes, and verify rendered screenshots across laptop, tablet, and phone viewports plus the empty and 5× overloaded states.

---

This repo is a working copy of one screen from a production studio's work tracker: **All work**, a list of 50 jobs across 5 clients. Every item has the same visual weight, so the late and blocked work hides among the rest.

![The starting screen](docs/starting-screen.png)

All names, clients and brands in this repo are made up.

## Your task

**1. Decide what matters (in your notes).** Write down the 3 questions a person opening this screen at 10 am most wants answered.

**2. Redesign the screen so each of those questions can be answered in under 5 seconds.** You may remove, group, hide behind a click, or reorder anything. You may not drop information the person needs.

**3. Build it here.** Change this page in place: HTML/CSS/JS, or move it to React or any framework you like. It must:

- work on a laptop screen and a phone screen, in light and dark themes
- read the real data from `data/` (filters must work on the data, not on a hard-coded mockup)
- show three states: normal, empty (no data), and overloaded (5x the normal data)

**Time:** about 5 hours in total. Take up to 5 days.

**AI tools are allowed.** Add a short note on how you used them.

## Run it

No install needed. From this folder:

```bash
python3 -m http.server 8000
# or: npx serve .
```

Then open http://localhost:8000. (Opening `index.html` directly won't load the data, because browsers block `fetch` from `file://`.)

## The data

- `data/work-items.json`: `today` (treat this as the current date) and the 50 `items`. Each has `id`, `title`, `client`, `brand`, `type`, `status` (`todo`, `in_progress`, `client_review`, `blocked`, `done`), `priority` (`low`, `normal`, `high`, `urgent`), `owners` (initials) and `due` (YYYY-MM-DD).
- `data/people-and-clients.json`: who the initials belong to, and each client's brands.

You may add fields if your design needs them; say which and why.

## How to submit

1. Click **Use this template** (or fork) to make your own copy, and work there. Please don't open pull requests against this repo.
2. Commit as you go: we read your commit history to see how the design changed.
3. Deploy it (Vercel, Netlify or GitHub Pages) and send us:
   - the link to your repo
   - the live link
   - a short note (max 1 page): your 3 questions, and what you removed, grouped and moved, and why.

## What we look at

- **Clarity and hierarchy:** the 3 questions are answerable at a glance; late work is obvious without reading.
- **What you cut or grouped, and why:** clear reasons tied to what the person needs.
- **Built page quality:** the live link works on phone and laptop, with real data and both themes.
- **States and real data:** empty and overloaded states handled well.
- **Consistency:** the same spacing, type sizes and colours throughout.
