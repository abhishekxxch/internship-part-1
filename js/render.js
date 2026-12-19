// Pure HTML rendering helpers for Workspace All work screen.

import {
  STATUS_META,
  STATUS_ORDER,
  PRIORITY_META,
  PRIORITY_ORDER,
  SCOPE_META,
  URGENCY_GROUPS,
  formatLongDate,
} from "./data.js";
import { icon, statusIconName } from "./icons.js";

export const GROUP_PAGE_SIZE = 25;

export function escapeHtml(text) {
  return String(text).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[c]);
}

export function renderStatusBadge(status) {
  const meta = STATUS_META[status] || { label: status };
  return `<span class="status-badge ${escapeHtml(status)}">${icon(statusIconName(status))}<span>${escapeHtml(meta.label)}</span></span>`;
}

export function renderPriorityBadge(priority) {
  const meta = PRIORITY_META[priority] || { label: priority };
  let mark = "";
  if (priority === "urgent") mark = icon("urgent");
  else if (priority === "high") mark = icon("high");
  return `<span class="priority-badge ${escapeHtml(priority)}">${mark}<span>${escapeHtml(meta.label)}</span></span>`;
}

export function renderModeButtons(currentMode, compact = false) {
  const modes = [
    { id: "normal", label: compact ? "50" : "Normal (50)", title: "Real dataset: 50 items" },
    { id: "empty", label: compact ? "Empty" : "Empty (0)", title: "Empty state: 0 items" },
    { id: "overloaded", label: compact ? "5×" : "5× (250)", title: "Overloaded state: 250 items" },
  ];
  return modes
    .map(
      (m) =>
        `<button type="button" class="seg-btn ${currentMode === m.id ? "is-active" : ""}" data-mode="${m.id}" aria-pressed="${currentMode === m.id}" title="${escapeHtml(m.title)}">${escapeHtml(m.label)}</button>`
    )
    .join("");
}

export function renderGroupButtons(currentGroup) {
  const options = [
    { id: "urgency", label: "Urgency" },
    { id: "client", label: "Client" },
    { id: "owner", label: "Owner" },
    { id: "none", label: "Flat" },
  ];
  return options
    .map(
      (opt) =>
        `<button type="button" class="seg-btn ${currentGroup === opt.id ? "is-active" : ""}" data-group="${opt.id}" aria-pressed="${currentGroup === opt.id}">${escapeHtml(opt.label)}</button>`
    )
    .join("");
}

export function renderSidebarNav(items, people, clientOrder, filters) {
  // Scope counts (open items)
  const scopeCounts = { all: 0, shoots: 0, post: 0, deliveries: 0 };
  const scopeAlerts = { all: 0, shoots: 0, post: 0, deliveries: 0 };

  const clientStats = Object.fromEntries(
    clientOrder.map((name) => [name, { open: 0, attention: 0 }])
  );
  const ownerStats = Object.fromEntries(
    people.map((p) => [p.initials, { open: 0, attention: 0 }])
  );

  for (const item of items) {
    if (item.isDone) continue;
    const isAlert = item.isOverdue || item.isBlocked;
    scopeCounts.all++;
    scopeCounts[item.scope] = (scopeCounts[item.scope] || 0) + 1;
    if (isAlert) {
      scopeAlerts.all++;
      scopeAlerts[item.scope] = (scopeAlerts[item.scope] || 0) + 1;
    }

    if (!clientStats[item.client]) clientStats[item.client] = { open: 0, attention: 0 };
    clientStats[item.client].open++;
    if (isAlert) clientStats[item.client].attention++;

    for (const initials of item.owners) {
      if (!ownerStats[initials]) ownerStats[initials] = { open: 0, attention: 0 };
      ownerStats[initials].open++;
      if (isAlert) ownerStats[initials].attention++;
    }
  }

  const scopeHtml = Object.entries(SCOPE_META)
    .map(([id, meta]) => {
      const isActive = filters.scope === id && filters.client === "all" && filters.owner === "all";
      const alertCount = scopeAlerts[id] || 0;
      return `
        <button type="button" class="nav-item ${isActive ? "is-active" : ""}" data-scope="${id}">
          <span class="nav-item-main">
            <span class="nav-item-label">${escapeHtml(meta.label)}</span>
          </span>
          <span class="nav-counts">
            ${alertCount > 0 ? `<span class="nav-alert-count" title="${alertCount} late or blocked">${alertCount}</span>` : ""}
            <span class="nav-count">${scopeCounts[id] || 0}</span>
          </span>
        </button>`;
    })
    .join("");

  const clientsHtml = clientOrder
    .map((name) => {
      const stats = clientStats[name] || { open: 0, attention: 0 };
      const isActive = filters.client === name;
      return `
        <button type="button" class="nav-item ${isActive ? "is-active" : ""}" data-client="${escapeHtml(name)}">
          <span class="nav-item-main">
            <span class="nav-item-label">${escapeHtml(name)}</span>
          </span>
          <span class="nav-counts">
            ${stats.attention > 0 ? `<span class="nav-alert-count" title="${stats.attention} late or blocked">${stats.attention}</span>` : ""}
            <span class="nav-count">${stats.open}</span>
          </span>
        </button>`;
    })
    .join("");

  const teamHtml = people
    .map((person) => {
      const stats = ownerStats[person.initials] || { open: 0, attention: 0 };
      const isActive = filters.owner === person.initials;
      return `
        <button type="button" class="nav-item ${isActive ? "is-active" : ""}" data-owner="${escapeHtml(person.initials)}" title="${escapeHtml(person.name)} · ${escapeHtml(person.role)}">
          <span class="nav-item-main">
            <span class="nav-avatar">${escapeHtml(person.initials)}</span>
            <span class="nav-item-label">${escapeHtml(person.name)}</span>
          </span>
          <span class="nav-counts">
            ${stats.attention > 0 ? `<span class="nav-alert-count" title="${stats.attention} late or blocked">${stats.attention}</span>` : ""}
            <span class="nav-count">${stats.open}</span>
          </span>
        </button>`;
    })
    .join("");

  return { scopeHtml, clientsHtml, teamHtml };
}

export function renderTriageStrip(counts, activeBucket) {
  const cells = [
    {
      id: "overdue",
      label: "Overdue",
      value: counts.overdue,
      tone: "overdue",
      iconName: "alert",
      note: counts.overdue > 0 ? "Past due, still open" : "All caught up",
    },
    {
      id: "blocked",
      label: "Blocked",
      value: counts.blocked,
      tone: "blocked",
      iconName: "blocked",
      note:
        counts.blockedOverdue > 0
          ? `${counts.blockedOverdue} also overdue`
          : counts.blocked > 0
            ? "Needs unblocking"
            : "Nothing blocked",
    },
    {
      id: "today",
      label: "Due today",
      value: counts.today,
      tone: "today",
      iconName: "today",
      note: counts.today > 0 ? "Fri, Nov 20" : "Nothing due today",
    },
    {
      id: "client_review",
      label: "Client review",
      value: counts.clientReview,
      tone: "review",
      iconName: "review",
      note:
        counts.clientReviewOverdue > 0
          ? `${counts.clientReviewOverdue} overdue`
          : counts.clientReview > 0
            ? "Waiting externally"
            : "None waiting",
    },
    {
      id: "soon",
      label: "Next 3 days",
      value: counts.soon,
      tone: "neutral",
      iconName: "calendar",
      note: counts.soon > 0 ? "Nov 21 – Nov 23" : "Clear window",
    },
    {
      id: "done",
      label: "Completed",
      value: counts.done,
      tone: "done",
      iconName: "done",
      note: counts.total > 0 ? `${Math.round((counts.done / counts.total) * 100)}% of scope` : "No items",
    },
  ];

  return cells
    .map((cell) => {
      const isActive = activeBucket === cell.id;
      const hasItems = cell.value > 0;
      return `
        <button
          type="button"
          class="triage-cell tone-${cell.tone} ${isActive ? "is-active" : ""} ${hasItems ? "has-items" : ""}"
          data-bucket="${cell.id}"
          aria-pressed="${isActive}"
          title="Filter by ${escapeHtml(cell.label.toLowerCase())}"
        >
          <span class="triage-top">${icon(cell.iconName)}<span>${escapeHtml(cell.label)}</span></span>
          <span class="triage-value">${cell.value}</span>
          <span class="triage-note">${escapeHtml(cell.note)}</span>
        </button>`;
    })
    .join("");
}

export function renderWorkloadStrip(items, people, activeOwner) {
  const stats = people.map((person) => {
    let open = 0;
    let lateOrBlocked = 0;
    for (const item of items) {
      if (item.isDone) continue;
      if (!item.owners.includes(person.initials)) continue;
      open++;
      if (item.isOverdue || item.isBlocked) lateOrBlocked++;
    }
    return { ...person, open, lateOrBlocked };
  });

  // Sort busiest first so overloaded owners are immediately visible
  stats.sort((a, b) => b.lateOrBlocked - a.lateOrBlocked || b.open - a.open || a.name.localeCompare(b.name));
  const maxOpen = Math.max(1, ...stats.map((s) => s.open));

  const pillsHtml = stats
    .map((s) => {
      const firstName = s.name.split(" ")[0];
      const latePct = Math.round((s.lateOrBlocked / maxOpen) * 100);
      const restPct = Math.round(((s.open - s.lateOrBlocked) / maxOpen) * 100);
      const isActive = activeOwner === s.initials;
      return `
        <button
          type="button"
          class="load-pill ${isActive ? "is-active" : ""}"
          data-owner-pill="${escapeHtml(s.initials)}"
          aria-pressed="${isActive}"
          title="${escapeHtml(s.name)} (${escapeHtml(s.role)}) — ${s.open} open${s.lateOrBlocked ? `, ${s.lateOrBlocked} late/blocked` : ""}"
        >
          <span class="load-initials">${escapeHtml(s.initials)}</span>
          <span class="load-name">${escapeHtml(firstName)}</span>
          <span class="load-meter" aria-hidden="true">
            ${latePct > 0 ? `<span class="load-meter-late" style="width:${latePct}%"></span>` : ""}
            ${restPct > 0 ? `<span class="load-meter-open" style="width:${restPct}%"></span>` : ""}
          </span>
          <span class="load-count">${s.open}</span>
          ${s.lateOrBlocked > 0 ? `<span class="load-late">${s.lateOrBlocked}!</span>` : ""}
        </button>`;
    })
    .join("");

  return `
    <span class="workload-label">Team load</span>
    <div class="workload-pills">${pillsHtml}</div>
  `;
}

export function renderFilterSelectOptions(clientOrder, types, filters, peopleMap) {
  const clientOpts = [
    `<option value="all">All clients</option>`,
    ...clientOrder.map(
      (c) => `<option value="${escapeHtml(c)}" ${filters.client === c ? "selected" : ""}>${escapeHtml(c)}</option>`
    ),
  ].join("");

  const statusOpts = [
    `<option value="active" ${filters.status === "active" ? "selected" : ""}>Open work</option>`,
    `<option value="all" ${filters.status === "all" ? "selected" : ""}>All statuses</option>`,
    ...STATUS_ORDER.map(
      (s) =>
        `<option value="${s}" ${filters.status === s ? "selected" : ""}>${escapeHtml(STATUS_META[s].label)}</option>`
    ),
  ].join("");

  const priorityOpts = [
    `<option value="all" ${filters.priority === "all" ? "selected" : ""}>All priorities</option>`,
    ...PRIORITY_ORDER.map(
      (p) =>
        `<option value="${p}" ${filters.priority === p ? "selected" : ""}>${escapeHtml(PRIORITY_META[p].label)}</option>`
    ),
  ].join("");

  const typeOpts = [
    `<option value="all" ${filters.type === "all" ? "selected" : ""}>All types</option>`,
    ...types.map(
      (t) => `<option value="${escapeHtml(t)}" ${filters.type === t ? "selected" : ""}>${escapeHtml(t)}</option>`
    ),
  ].join("");

  return { clientOpts, statusOpts, priorityOpts, typeOpts, peopleMap };
}

export function renderActiveChips(filters, peopleMap) {
  const chips = [];
  if (filters.scope !== "all") {
    chips.push({ key: "scope", label: `Scope: ${SCOPE_META[filters.scope]?.label || filters.scope}` });
  }
  if (filters.bucket !== "all") {
    const names = {
      overdue: "Overdue",
      blocked: "Blocked",
      today: "Due today",
      client_review: "Client review",
      soon: "Next 3 days",
      done: "Completed",
    };
    chips.push({ key: "bucket", label: `Bucket: ${names[filters.bucket] || filters.bucket}` });
  }
  if (filters.client !== "all") {
    chips.push({ key: "client", label: `Client: ${filters.client}` });
  }
  if (filters.owner !== "all") {
    const person = peopleMap[filters.owner];
    chips.push({ key: "owner", label: `Owner: ${person ? person.name : filters.owner}` });
  }
  if (filters.status !== "active") {
    const label = filters.status === "all" ? "All (incl. done)" : STATUS_META[filters.status]?.label || filters.status;
    chips.push({ key: "status", label: `Status: ${label}` });
  }
  if (filters.priority !== "all") {
    chips.push({ key: "priority", label: `Priority: ${PRIORITY_META[filters.priority]?.label || filters.priority}` });
  }
  if (filters.type !== "all") {
    chips.push({ key: "type", label: `Type: ${filters.type}` });
  }
  if (filters.q.trim()) {
    chips.push({ key: "q", label: `Search: “${filters.q.trim()}”` });
  }

  if (chips.length === 0) return "";
  return `
    ${chips
      .map(
        (chip) =>
          `<span class="filter-chip">${escapeHtml(chip.label)}<button type="button" data-clear-filter="${chip.key}" aria-label="Remove ${escapeHtml(chip.label)}">${icon("close")}</button></span>`
      )
      .join("")}
    <button type="button" class="chip-reset" data-reset-all="true">Reset all</button>
  `;
}

function renderRow(item, selectedId) {
  const rowClasses = ["work-row"];
  if (item.isDone) rowClasses.push("is-done");
  if (item.isBlocked) rowClasses.push("is-blocked");
  else if (item.isOverdue) rowClasses.push("is-overdue");
  if (selectedId === item.id) rowClasses.push("is-selected");

  const dueClass = item.isDone
    ? "is-done"
    : item.isOverdue
      ? "is-overdue"
      : item.isDueToday
        ? "is-today"
        : "";

  const clientBrand =
    item.brand && item.brand !== item.client
      ? `${escapeHtml(item.client)} <span class="meta-sep">·</span> ${escapeHtml(item.brand)}`
      : escapeHtml(item.client);

  const ownersHtml = item.ownerDetails
    .map(
      (o) =>
        `<span class="owner-chip" title="${escapeHtml(o.name)} · ${escapeHtml(o.role)}">${escapeHtml(o.initials)}</span>`
    )
    .join("");

  return `
    <li class="${rowClasses.join(" ")}" role="button" tabindex="0" data-item-id="${escapeHtml(item.id)}" aria-label="${escapeHtml(item.id)}: ${escapeHtml(item.title)}, ${escapeHtml(STATUS_META[item.status]?.label)}, ${escapeHtml(item.relativeDue)}">
      <div class="cell-main">
        <div class="row-title-line">
          <span class="row-title">${escapeHtml(item.title)}</span>
        </div>
        <div class="row-meta">
          <span class="row-id">${escapeHtml(item.id)}</span>
          <span class="meta-sep">·</span>
          <span>${clientBrand}</span>
          <span class="row-meta-type"><span class="meta-sep">·</span> ${escapeHtml(item.type)}</span>
        </div>
      </div>

      <div class="cell-type">${escapeHtml(item.type)}</div>

      <div class="mobile-badges">
        <div class="cell-status">${renderStatusBadge(item.status)}</div>
        <div class="cell-priority">${renderPriorityBadge(item.priority)}</div>
      </div>

      <div class="cell-owners">
        <div class="owners-stack">${ownersHtml}</div>
      </div>

      <div class="cell-due">
        <span class="due-relative ${dueClass}">${escapeHtml(item.relativeDue)}</span>
        <span class="due-date">${escapeHtml(item.dueLabel)}</span>
      </div>
    </li>`;
}

function renderColumnHeader() {
  return `
    <div class="list-col-head" aria-hidden="true">
      <span>Work item</span>
      <span class="col-type">Type</span>
      <span>Status</span>
      <span>Priority</span>
      <span>Owners</span>
      <span class="col-due">Due</span>
    </div>`;
}

export function buildGroups(items, groupBy, peopleMap, clientOrder, filters) {
  if (groupBy === "none") {
    return [
      {
        id: "all",
        label: "All matching items",
        hint: `${items.length} shown`,
        icon: "list",
        tone: "neutral",
        defaultCollapsed: false,
        items,
      },
    ];
  }

  if (groupBy === "urgency") {
    const bucketMap = new Map(URGENCY_GROUPS.map((g) => [g.id, []]));
    for (const item of items) {
      bucketMap.get(item.urgencyBucket).push(item);
    }

    return URGENCY_GROUPS.map((meta) => {
      const groupItems = bucketMap.get(meta.id) || [];
      let hint = meta.hint;
      // Clarify overlap honestly when client review items appear in Blocked/Overdue/Today
      if (meta.id === "client_review") {
        const crOverdue = (bucketMap.get("overdue") || []).filter((i) => i.isClientReview).length;
        const crToday = (bucketMap.get("today") || []).filter((i) => i.isClientReview).length;
        const notes = [];
        if (crOverdue > 0) notes.push(`${crOverdue} overdue`);
        if (crToday > 0) notes.push(`${crToday} due today`);
        if (notes.length > 0) hint = `${notes.join(" & ")} shown above`;
      }
      // Don't collapse Completed if the user explicitly filtered to Done or a search query
      const defaultCollapsed =
        meta.id === "done" && (filters.bucket === "done" || filters.status === "done" || filters.q.trim() !== "")
          ? false
          : meta.defaultCollapsed;
      return { ...meta, hint, defaultCollapsed, items: groupItems };
    }).filter((g) => g.items.length > 0);
  }

  if (groupBy === "client") {
    const map = new Map();
    for (const name of clientOrder) map.set(name, []);
    for (const item of items) {
      if (!map.has(item.client)) map.set(item.client, []);
      map.get(item.client).push(item);
    }
    return [...map.entries()]
      .filter(([, list]) => list.length > 0)
      .map(([name, list]) => {
        const late = list.filter((i) => i.isOverdue).length;
        const blocked = list.filter((i) => i.isBlocked).length;
        const parts = [];
        if (blocked > 0) parts.push(`${blocked} blocked`);
        if (late > 0) parts.push(`${late} overdue`);
        return {
          id: `client:${name}`,
          label: name,
          hint: parts.length > 0 ? parts.join(" · ") : "On track",
          icon: "layers",
          tone: blocked > 0 ? "blocked" : late > 0 ? "overdue" : "neutral",
          defaultCollapsed: false,
          items: list,
        };
      });
  }

  // Group by owner (items with 2 owners appear under each owner with a subtle note)
  const ownerMap = new Map();
  for (const item of items) {
    for (const initials of item.owners) {
      if (!ownerMap.has(initials)) ownerMap.set(initials, []);
      ownerMap.get(initials).push(item);
    }
  }
  return [...ownerMap.entries()]
    .sort((a, b) => {
      const aLate = a[1].filter((i) => i.isOverdue || i.isBlocked).length;
      const bLate = b[1].filter((i) => i.isOverdue || i.isBlocked).length;
      return bLate - aLate || b[1].length - a[1].length;
    })
    .map(([initials, list]) => {
      const person = peopleMap[initials];
      const late = list.filter((i) => i.isOverdue).length;
      const blocked = list.filter((i) => i.isBlocked).length;
      const parts = [person ? person.role : ""];
      if (blocked > 0) parts.push(`${blocked} blocked`);
      if (late > 0) parts.push(`${late} overdue`);
      return {
        id: `owner:${initials}`,
        label: person ? `${person.name} (${initials})` : initials,
        hint: parts.filter(Boolean).join(" · "),
        icon: "clock",
        tone: blocked > 0 ? "blocked" : late > 0 ? "overdue" : "neutral",
        defaultCollapsed: false,
        items: list,
      };
    });
}

export function renderWorkGroups(groups, collapsedSet, expandedCaps, selectedId) {
  return groups
    .map((group) => {
      const isCollapsed = collapsedSet.has(group.id);
      const cap = expandedCaps.get(group.id) || GROUP_PAGE_SIZE;
      const visibleItems = group.items.slice(0, cap);
      const remaining = group.items.length - visibleItems.length;

      return `
        <article class="work-group tone-${group.tone}">
          <button
            type="button"
            class="group-header"
            data-toggle-group="${escapeHtml(group.id)}"
            aria-expanded="${!isCollapsed}"
          >
            <span class="group-header-left">
              <span class="group-chevron">${icon("chevronDown")}</span>
              <span class="group-icon">${icon(group.icon)}</span>
              <span class="group-title">${escapeHtml(group.label)}</span>
              <span class="group-count">${group.items.length}</span>
            </span>
            <span class="group-header-hint">${escapeHtml(group.hint)}</span>
          </button>

          ${
            isCollapsed
              ? ""
              : `
            ${renderColumnHeader()}
            <ul class="work-rows" role="list">
              ${visibleItems.map((item) => renderRow(item, selectedId)).join("")}
            </ul>
            ${
              remaining > 0
                ? `
              <div class="group-more">
                <span>Showing ${visibleItems.length} of ${group.items.length} items</span>
                <div class="group-more-actions">
                  <button type="button" class="btn-secondary" data-show-more="${escapeHtml(group.id)}" data-step="${GROUP_PAGE_SIZE}">Show ${Math.min(GROUP_PAGE_SIZE, remaining)} more</button>
                  <button type="button" class="btn-secondary" data-show-all="${escapeHtml(group.id)}" data-total="${group.items.length}">Show all ${group.items.length}</button>
                </div>
              </div>`
                : ""
            }
          `
          }
        </article>`;
    })
    .join("");
}

export function renderEmptyState(kind, detail = "") {
  if (kind === "dataset-empty") {
    return `
      <div class="empty-state" role="status">
        <div class="empty-icon">${icon("inbox")}</div>
        <h2>No work items yet</h2>
        <p>When jobs are added to <code>data/work-items.json</code>, overdue, blocked, and due-today items will be triaged here automatically.</p>
        <div class="empty-actions">
          <button type="button" class="btn-primary" data-mode="normal">Load sample data (50 items)</button>
          <button type="button" class="btn-secondary" data-mode="overloaded">Try 5× overloaded (250)</button>
        </div>
      </div>`;
  }

  if (kind === "error") {
    return `
      <div class="empty-state" role="alert">
        <div class="empty-icon">${icon("warning")}</div>
        <h2>Couldn’t load work items</h2>
        <p>${escapeHtml(detail || "Make sure you serve this folder over HTTP (for example, npx serve . or python3 -m http.server 8000).")}</p>
        <div class="empty-actions">
          <button type="button" class="btn-primary" data-retry="true">Try again</button>
        </div>
      </div>`;
  }

  return `
    <div class="empty-state" role="status">
      <div class="empty-icon">${icon("search")}</div>
      <h2>No matching work items</h2>
      <p>${escapeHtml(detail || "Try widening your search or clearing one of the active filters.")}</p>
      <div class="empty-actions">
        <button type="button" class="btn-primary" data-reset-all="true">Clear filters</button>
      </div>
    </div>`;
}

export function renderDetailDrawer(item, allItems, today, position, totalCount, isEdited) {
  const dueClass = item.isDone
    ? "is-done"
    : item.isOverdue
      ? "is-overdue"
      : item.isDueToday
        ? "is-today"
        : "";

  const dueDetail = item.isDone
    ? `Completed · Originally due ${item.dueLong}`
    : item.isOverdue
      ? `${item.relativeDue} · Due ${item.dueLong}`
      : item.isDueToday
        ? `Due today · ${item.dueLong}`
        : `${item.relativeDue} · Due ${item.dueLong}`;

  // Detect duplicate-title siblings (important in this dataset!)
  const baseTitle = item.title.replace(/ · (Cutdown|Paid social|Localization|Archive refresh)$/, "");
  const siblings = allItems.filter(
    (other) => other.id !== item.id && other.title.startsWith(baseTitle) && other.client === item.client
  );

  const statusOptions = STATUS_ORDER.map(
    (s) =>
      `<option value="${s}" ${item.status === s ? "selected" : ""}>${escapeHtml(STATUS_META[s].label)}</option>`
  ).join("");

  const priorityOptions = PRIORITY_ORDER.map(
    (p) =>
      `<option value="${p}" ${item.priority === p ? "selected" : ""}>${escapeHtml(PRIORITY_META[p].label)}</option>`
  ).join("");

  const ownersHtml = item.ownerDetails
    .map(
      (o) => `
      <button type="button" class="owner-card" data-drawer-filter-owner="${escapeHtml(o.initials)}">
        <span class="owner-card-left">
          <span class="owner-card-avatar">${escapeHtml(o.initials)}</span>
          <span>
            <span class="owner-card-name" style="display:block">${escapeHtml(o.name)}</span>
            <span class="owner-card-role" style="display:block">${escapeHtml(o.role)} · ${escapeHtml(o.initials)}</span>
          </span>
        </span>
        <span class="owner-card-action">Filter</span>
      </button>`
    )
    .join("");

  const siblingsHtml =
    siblings.length > 0
      ? `
      <section class="drawer-section">
        <span class="drawer-section-label">Same-title items (${siblings.length})</span>
        <div class="siblings-list">
          ${siblings
            .slice(0, 6)
            .map(
              (s) => `
            <button type="button" class="sibling-item" data-open-item="${escapeHtml(s.id)}">
              <span>
                <span class="row-id">${escapeHtml(s.id)}</span>
                <span style="margin-left:6px;color:var(--ink-soft)">${escapeHtml(s.dueLabel)}</span>
              </span>
              ${renderStatusBadge(s.status)}
            </button>`
            )
            .join("")}
        </div>
      </section>`
      : "";

  return `
    <div class="drawer-head">
      <div class="drawer-head-left">
        <button type="button" class="drawer-id-btn" data-copy-id="${escapeHtml(item.id)}" title="Copy item ID">
          <span>${escapeHtml(item.id)}</span>
          ${icon("copy")}
        </button>
        ${totalCount > 1 ? `<span style="font-size:0.75rem;color:var(--muted);font-variant-numeric:tabular-nums">${position + 1} / ${totalCount}</span>` : ""}
      </div>
      <div class="drawer-nav">
        <button type="button" class="icon-btn" data-drawer-prev="true" ${position <= 0 ? "disabled" : ""} aria-label="Previous item" title="Previous (←)">${icon("chevronLeft")}</button>
        <button type="button" class="icon-btn" data-drawer-next="true" ${position >= totalCount - 1 ? "disabled" : ""} aria-label="Next item" title="Next (→)">${icon("chevronRight")}</button>
        <button type="button" class="icon-btn" data-drawer-close="true" aria-label="Close details" title="Close (Esc)">${icon("close")}</button>
      </div>
    </div>

    <div class="drawer-body">
      <div>
        <h2 class="drawer-title" id="drawer-title">${escapeHtml(item.title)}</h2>
      </div>

      <div class="drawer-due-banner ${dueClass}">
        ${icon(item.isDone ? "done" : item.isOverdue ? "alert" : "calendar")}
        <span>${escapeHtml(dueDetail)}</span>
      </div>

      <section class="drawer-section">
        <span class="drawer-section-label">Triage update (session only)</span>
        <div class="drawer-edit-grid">
          <div class="drawer-field">
            <label for="drawer-status">Status</label>
            <select id="drawer-status" data-edit-field="status">${statusOptions}</select>
          </div>
          <div class="drawer-field">
            <label for="drawer-priority">Priority</label>
            <select id="drawer-priority" data-edit-field="priority">${priorityOptions}</select>
          </div>
        </div>
      </section>

      <dl class="drawer-meta-grid">
        <dt>Client</dt>
        <dd><button type="button" class="inline-link-btn" data-drawer-filter-client="${escapeHtml(item.client)}">${escapeHtml(item.client)}</button></dd>
        <dt>Brand</dt>
        <dd>${escapeHtml(item.brand)}</dd>
        <dt>Work type</dt>
        <dd><button type="button" class="inline-link-btn" data-drawer-filter-type="${escapeHtml(item.type)}">${escapeHtml(item.type)}</button></dd>
        <dt>Current date</dt>
        <dd style="font-weight:400;color:var(--ink-soft)">${escapeHtml(formatLongDate(today))}</dd>
        <dt>Due ISO</dt>
        <dd style="font-family:var(--mono);font-size:0.78rem;font-weight:400">${escapeHtml(item.due)}</dd>
      </dl>

      <section class="drawer-section">
        <span class="drawer-section-label">Owners (${item.ownerDetails.length})</span>
        <div class="owner-card-list">${ownersHtml}</div>
      </section>

      ${siblingsHtml}
    </div>

    <div class="drawer-foot">
      <span>${isEdited ? "Modified in this session" : "Source: data/work-items.json"}</span>
      ${isEdited ? `<button type="button" class="text-btn" data-revert-item="${escapeHtml(item.id)}">Revert item</button>` : `<span>Use ← / → to browse</span>`}
    </div>
  `;
}
