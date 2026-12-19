// Loads real studio data from data/ and computes derived triage fields.

export const STATUS_ORDER = ["blocked", "client_review", "in_progress", "todo", "done"];

export const STATUS_META = {
  blocked: { label: "Blocked", short: "Blocked", rank: 0 },
  client_review: { label: "Client review", short: "Review", rank: 1 },
  in_progress: { label: "In progress", short: "In progress", rank: 2 },
  todo: { label: "To do", short: "To do", rank: 3 },
  done: { label: "Done", short: "Done", rank: 4 },
};

export const PRIORITY_ORDER = ["urgent", "high", "normal", "low"];

export const PRIORITY_META = {
  urgent: { label: "Urgent", rank: 0 },
  high: { label: "High", rank: 1 },
  normal: { label: "Normal", rank: 2 },
  low: { label: "Low", rank: 3 },
};

export const SCOPE_META = {
  all: { label: "All work", types: null },
  shoots: { label: "Shoots", types: ["Shoot Prep", "Script"] },
  post: {
    label: "Post",
    types: [
      "Offline Cut",
      "Online Cut",
      "Edit Feedback",
      "Colour Grade",
      "Sound Mix",
      "Thumbnail",
      "Caption Copy",
      "Storyboard",
    ],
  },
  deliveries: { label: "Deliveries", types: ["Final Delivery"] },
};

export const URGENCY_GROUPS = [
  {
    id: "blocked",
    label: "Blocked",
    hint: "Unblock or reassign first",
    icon: "blocked",
    tone: "blocked",
    defaultCollapsed: false,
  },
  {
    id: "overdue",
    label: "Overdue",
    hint: "Past due date — needs action today",
    icon: "alert",
    tone: "overdue",
    defaultCollapsed: false,
  },
  {
    id: "today",
    label: "Due today",
    hint: "Commitments due by end of day",
    icon: "today",
    tone: "today",
    defaultCollapsed: false,
  },
  {
    id: "client_review",
    label: "Waiting on client",
    hint: "Upcoming items in client review",
    icon: "review",
    tone: "review",
    defaultCollapsed: false,
  },
  {
    id: "soon",
    label: "Next 3 days",
    hint: "Due soon — keep on track",
    icon: "calendar",
    tone: "neutral",
    defaultCollapsed: false,
  },
  {
    id: "later",
    label: "Later",
    hint: "More than 3 days out",
    icon: "clock",
    tone: "muted",
    defaultCollapsed: false,
  },
  {
    id: "done",
    label: "Completed",
    hint: "Collapsed by default to keep active work clear",
    icon: "done",
    tone: "done",
    defaultCollapsed: true,
  },
];

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function parseIsoDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

export function addDaysIso(iso, deltaDays) {
  const date = parseIsoDate(iso);
  date.setUTCDate(date.getUTCDate() + deltaDays);
  return date.toISOString().slice(0, 10);
}

export function diffDays(isoA, isoB) {
  const msPerDay = 86400000;
  return Math.round((parseIsoDate(isoA) - parseIsoDate(isoB)) / msPerDay);
}

export function formatShortDate(iso) {
  const date = parseIsoDate(iso);
  return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}`;
}

export function formatLongDate(iso) {
  const date = parseIsoDate(iso);
  return `${WEEKDAYS[date.getUTCDay()]}, ${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
}

export function formatRelativeDue(daysDelta, isDone) {
  if (isDone) return "Completed";
  if (daysDelta < 0) return `${Math.abs(daysDelta)}d late`;
  if (daysDelta === 0) return "Today";
  if (daysDelta === 1) return "Tomorrow";
  if (daysDelta <= 7) return `In ${daysDelta}d`;
  const weeks = Math.round(daysDelta / 7);
  return `In ${daysDelta}d (${weeks}w)`;
}

export function getScopeForType(type) {
  for (const [scopeId, meta] of Object.entries(SCOPE_META)) {
    if (meta.types && meta.types.includes(type)) return scopeId;
  }
  return "post";
}

export function enrichItem(raw, today, peopleMap) {
  const isDone = raw.status === "done";
  const isBlocked = raw.status === "blocked";
  const isClientReview = raw.status === "client_review";
  const daysDelta = diffDays(raw.due, today);
  const isOverdue = !isDone && daysDelta < 0;
  const isDueToday = !isDone && daysDelta === 0;
  const isDueSoon = !isDone && daysDelta >= 1 && daysDelta <= 3;

  // Non-overlapping bucket assignment for the default 10am triage view
  let urgencyBucket;
  if (isDone) urgencyBucket = "done";
  else if (isBlocked) urgencyBucket = "blocked";
  else if (isOverdue) urgencyBucket = "overdue";
  else if (isDueToday) urgencyBucket = "today";
  else if (isClientReview) urgencyBucket = "client_review";
  else if (isDueSoon) urgencyBucket = "soon";
  else urgencyBucket = "later";

  // Compact client/brand label without duplicating the brand prefix needlessly
  const ownerDetails = raw.owners.map(
    (initials) => peopleMap[initials] || { initials, name: initials, role: "Team member" }
  );

  return {
    ...raw,
    isDone,
    isBlocked,
    isClientReview,
    daysDelta,
    isOverdue,
    isDueToday,
    isDueSoon,
    urgencyBucket,
    scope: getScopeForType(raw.type),
    dueLabel: formatShortDate(raw.due),
    dueLong: formatLongDate(raw.due),
    relativeDue: formatRelativeDue(daysDelta, isDone),
    ownerDetails,
    searchText: [
      raw.id,
      raw.title,
      raw.client,
      raw.brand,
      raw.type,
      STATUS_META[raw.status]?.label || raw.status,
      raw.priority,
      ...ownerDetails.map((o) => `${o.initials} ${o.name} ${o.role}`),
    ]
      .join(" ")
      .toLowerCase(),
  };
}

// Deterministic pseudo-random generator for reproducible 5x overloaded state
function createRng(seed = 20261120) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const WAVE_SUFFIXES = [
  "",
  " · Cutdown",
  " · Paid social",
  " · Localization",
  " · Archive refresh",
];

const STATUS_POOL = ["todo", "in_progress", "in_progress", "client_review", "blocked", "done"];
const PRIORITY_POOL = ["low", "normal", "normal", "normal", "high", "urgent"];

export function buildOverloadedItems(baseItems, today, multiplier = 5) {
  const rng = createRng(20261120);
  const expanded = [];
  let nextNum = 101 + baseItems.length;

  // Keep the real 50 items first so baseline items stay recognizable
  for (const item of baseItems) {
    expanded.push({ ...item, owners: [...item.owners] });
  }

  for (let wave = 1; wave < multiplier; wave++) {
    const suffix = WAVE_SUFFIXES[wave % WAVE_SUFFIXES.length];
    for (const src of baseItems) {
      const id = `WRD-${nextNum++}`;
      const shift = Math.floor(rng() * 34) - 11; // -11 to +22 days relative to source
      const baseDue = addDaysIso(today, shift);
      const status = STATUS_POOL[Math.floor(rng() * STATUS_POOL.length)];
      const priority = PRIORITY_POOL[Math.floor(rng() * PRIORITY_POOL.length)];
      expanded.push({
        ...src,
        id,
        title: `${src.title}${suffix}`,
        status,
        priority,
        due: baseDue,
        owners: [...src.owners],
      });
    }
  }

  return expanded;
}

export async function loadStudioData() {
  const [workRes, peopleRes] = await Promise.all([
    fetch("data/work-items.json"),
    fetch("data/people-and-clients.json"),
  ]);

  if (!workRes.ok) {
    throw new Error(`Could not load data/work-items.json (HTTP ${workRes.status})`);
  }
  if (!peopleRes.ok) {
    throw new Error(`Could not load data/people-and-clients.json (HTTP ${peopleRes.status})`);
  }

  const workData = await workRes.json();
  const peopleData = await peopleRes.json();

  const peopleMap = Object.fromEntries(peopleData.people.map((p) => [p.initials, p]));
  const clientOrder = peopleData.clients.map((c) => c.name);

  return {
    today: workData.today,
    baseItems: workData.items,
    people: peopleData.people,
    peopleMap,
    clients: peopleData.clients,
    clientOrder,
  };
}
