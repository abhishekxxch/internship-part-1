// URL-synced application state, filtering, sorting, and theme persistence.

import { STATUS_META, PRIORITY_META } from "./data.js";

export const DEFAULT_FILTERS = {
  scope: "all",       // all | shoots | post | deliveries
  client: "all",      // all | <client name>
  owner: "all",       // all | <initials>
  bucket: "all",      // all | overdue | blocked | today | client_review | soon | done
  status: "active",   // active | all | blocked | client_review | in_progress | todo | done
  priority: "all",    // all | urgent | high | normal | low
  type: "all",        // all | <type>
  q: "",
  groupBy: "urgency", // urgency | client | owner | none
  sortBy: "urgency",  // urgency | due | priority | id | client
  mode: "normal",     // normal | empty | overloaded
};

const VALID_MODES = new Set(["normal", "empty", "overloaded"]);
const VALID_SCOPES = new Set(["all", "shoots", "post", "deliveries"]);
const VALID_GROUPS = new Set(["urgency", "client", "owner", "none"]);
const VALID_SORTS = new Set(["urgency", "due", "priority", "id", "client"]);

export function readFiltersFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const f = { ...DEFAULT_FILTERS };

  const mode = params.get("mode");
  if (VALID_MODES.has(mode)) f.mode = mode;

  const scope = params.get("scope");
  if (VALID_SCOPES.has(scope)) f.scope = scope;

  const client = params.get("client");
  if (client) f.client = client;

  const owner = params.get("owner");
  if (owner) f.owner = owner;

  const bucket = params.get("bucket");
  if (bucket) f.bucket = bucket;

  const status = params.get("status");
  if (status) f.status = status;

  const priority = params.get("priority");
  if (priority) f.priority = priority;

  const type = params.get("type");
  if (type) f.type = type;

  const q = params.get("q");
  if (q) f.q = q;

  const groupBy = params.get("group");
  if (VALID_GROUPS.has(groupBy)) f.groupBy = groupBy;

  const sortBy = params.get("sort");
  if (VALID_SORTS.has(sortBy)) f.sortBy = sortBy;

  return f;
}

export function writeFiltersToUrl(filters) {
  const params = new URLSearchParams();
  if (filters.mode !== DEFAULT_FILTERS.mode) params.set("mode", filters.mode);
  if (filters.scope !== DEFAULT_FILTERS.scope) params.set("scope", filters.scope);
  if (filters.client !== DEFAULT_FILTERS.client) params.set("client", filters.client);
  if (filters.owner !== DEFAULT_FILTERS.owner) params.set("owner", filters.owner);
  if (filters.bucket !== DEFAULT_FILTERS.bucket) params.set("bucket", filters.bucket);
  if (filters.status !== DEFAULT_FILTERS.status) params.set("status", filters.status);
  if (filters.priority !== DEFAULT_FILTERS.priority) params.set("priority", filters.priority);
  if (filters.type !== DEFAULT_FILTERS.type) params.set("type", filters.type);
  if (filters.q.trim()) params.set("q", filters.q.trim());
  if (filters.groupBy !== DEFAULT_FILTERS.groupBy) params.set("group", filters.groupBy);
  if (filters.sortBy !== DEFAULT_FILTERS.sortBy) params.set("sort", filters.sortBy);

  const query = params.toString();
  const nextUrl = query ? `${window.location.pathname}?${query}` : window.location.pathname;
  window.history.replaceState(null, "", nextUrl);
}

export function hasActiveFacetFilters(filters) {
  return (
    filters.scope !== "all" ||
    filters.client !== "all" ||
    filters.owner !== "all" ||
    filters.bucket !== "all" ||
    filters.status !== DEFAULT_FILTERS.status ||
    filters.priority !== "all" ||
    filters.type !== "all" ||
    filters.q.trim() !== ""
  );
}

// Filters items by scope/client/owner/search/priority/type BEFORE bucket filter
// so the triage summary counts reflect the current scope honestly.
export function applyBaseScope(items, filters) {
  const query = filters.q.trim().toLowerCase();
  return items.filter((item) => {
    if (filters.scope !== "all" && item.scope !== filters.scope) return false;
    if (filters.client !== "all" && item.client !== filters.client) return false;
    if (filters.owner !== "all" && !item.owners.includes(filters.owner)) return false;
    if (filters.priority !== "all" && item.priority !== filters.priority) return false;
    if (filters.type !== "all" && item.type !== filters.type) return false;
    if (query && !item.searchText.includes(query)) return false;
    return true;
  });
}

export function applyBucketAndStatus(scopedItems, filters) {
  return scopedItems.filter((item) => {
    // Triage bucket filter overrides the default active/done split when set
    if (filters.bucket !== "all") {
      if (filters.bucket === "overdue") return item.isOverdue;
      if (filters.bucket === "blocked") return item.isBlocked;
      if (filters.bucket === "today") return item.isDueToday;
      if (filters.bucket === "client_review") return item.isClientReview;
      if (filters.bucket === "soon") return item.isDueSoon;
      if (filters.bucket === "done") return item.isDone;
    }

    if (filters.status === "active") {
      // Keep done items visible in the default collapsed Completed group when grouping by urgency
      if (filters.groupBy === "urgency") return true;
      return !item.isDone;
    }
    if (filters.status === "all") return true;
    return item.status === filters.status;
  });
}

export function computeTriageCounts(scopedItems) {
  let overdue = 0;
  let blocked = 0;
  let blockedOverdue = 0;
  let today = 0;
  let clientReview = 0;
  let clientReviewOverdue = 0;
  let clientReviewToday = 0;
  let soon = 0;
  let done = 0;
  let open = 0;

  for (const item of scopedItems) {
    if (item.isDone) {
      done++;
      continue;
    }
    open++;
    if (item.isOverdue) overdue++;
    if (item.isBlocked) {
      blocked++;
      if (item.isOverdue) blockedOverdue++;
    }
    if (item.isDueToday) today++;
    if (item.isClientReview) {
      clientReview++;
      if (item.isOverdue) clientReviewOverdue++;
      if (item.isDueToday) clientReviewToday++;
    }
    if (item.isDueSoon) soon++;
  }

  return {
    total: scopedItems.length,
    open,
    done,
    overdue,
    blocked,
    blockedOverdue,
    today,
    clientReview,
    clientReviewOverdue,
    clientReviewToday,
    soon,
  };
}

export function sortItems(items, sortBy) {
  const copy = [...items];
  copy.sort((a, b) => {
    if (sortBy === "due") {
      return a.daysDelta - b.daysDelta || rankPriority(a) - rankPriority(b) || a.id.localeCompare(b.id);
    }
    if (sortBy === "priority") {
      return rankPriority(a) - rankPriority(b) || a.daysDelta - b.daysDelta || a.id.localeCompare(b.id);
    }
    if (sortBy === "id") {
      return a.id.localeCompare(b.id, undefined, { numeric: true });
    }
    if (sortBy === "client") {
      return a.client.localeCompare(b.client) || a.daysDelta - b.daysDelta || a.id.localeCompare(b.id);
    }
    // Default "urgency": blocked/overdue/urgent first, then earliest due
    const doneDiff = (a.isDone ? 1 : 0) - (b.isDone ? 1 : 0);
    if (doneDiff !== 0) return doneDiff;
    const statusDiff = (a.isBlocked ? 0 : 1) - (b.isBlocked ? 0 : 1);
    if (statusDiff !== 0 && !a.isOverdue && !b.isOverdue) return statusDiff;
    const overdueDiff = (a.isOverdue ? 0 : 1) - (b.isOverdue ? 0 : 1);
    if (overdueDiff !== 0) return overdueDiff;
    if (a.isOverdue && b.isOverdue) {
      return rankPriority(a) - rankPriority(b) || a.daysDelta - b.daysDelta || a.id.localeCompare(b.id);
    }
    return a.daysDelta - b.daysDelta || rankPriority(a) - rankPriority(b) || rankStatus(a) - rankStatus(b);
  });
  return copy;
}

function rankPriority(item) {
  return PRIORITY_META[item.priority]?.rank ?? 9;
}

function rankStatus(item) {
  return STATUS_META[item.status]?.rank ?? 9;
}

const THEME_KEY = "workspace-theme";

export function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === "light" || saved === "dark") return saved;
  } catch {
    // Ignore storage errors in private browsing
  }
  return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function applyTheme(theme) {
  document.documentElement.setAttribute("data-theme", theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Ignore storage errors
  }
}
