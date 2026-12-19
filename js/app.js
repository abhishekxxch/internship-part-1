// Main application controller for the redesigned All work screen.

import {
  loadStudioData,
  enrichItem,
  buildOverloadedItems,
  formatLongDate,
  SCOPE_META,
} from "./data.js";
import { icon } from "./icons.js";
import {
  DEFAULT_FILTERS,
  readFiltersFromUrl,
  writeFiltersToUrl,
  hasActiveFacetFilters,
  applyBaseScope,
  applyBucketAndStatus,
  computeTriageCounts,
  sortItems,
  getInitialTheme,
  applyTheme,
} from "./state.js";
import {
  GROUP_PAGE_SIZE,
  renderModeButtons,
  renderGroupButtons,
  renderSidebarNav,
  renderTriageStrip,
  renderWorkloadStrip,
  renderFilterSelectOptions,
  renderActiveChips,
  buildGroups,
  renderWorkGroups,
  renderEmptyState,
  renderDetailDrawer,
} from "./render.js";

const appState = {
  studio: null,
  filters: readFiltersFromUrl(),
  theme: getInitialTheme(),
  overrides: new Map(),      // id -> { status?, priority? } for session-only edits
  collapsedGroups: new Set(),
  userToggledGroups: new Set(),
  expandedCaps: new Map(),
  selectedId: null,
  visibleOrder: [],          // flattened item IDs for drawer Prev/Next navigation
  error: null,
  toastTimer: null,
};

const els = {
  sidebar: document.getElementById("sidebar"),
  sidebarBackdrop: document.getElementById("sidebar-backdrop"),
  sidebarClose: document.getElementById("sidebar-close"),
  mobileMenuBtn: document.getElementById("mobile-menu-btn"),
  scopeLinks: document.getElementById("scope-links"),
  clientLinks: document.getElementById("client-links"),
  teamLinks: document.getElementById("team-links"),
  sidebarModeSwitcher: document.getElementById("sidebar-mode-switcher"),
  headerModeSwitcher: document.getElementById("header-mode-switcher"),
  themeToggle: document.getElementById("theme-toggle"),
  pageTitle: document.getElementById("page-title"),
  subtitle: document.getElementById("subtitle"),
  modeBanner: document.getElementById("mode-banner"),
  triageStrip: document.getElementById("triage-strip"),
  workloadStrip: document.getElementById("workload-strip"),
  searchIcon: document.getElementById("search-icon"),
  searchInput: document.getElementById("search-input"),
  searchClear: document.getElementById("search-clear"),
  filterClient: document.getElementById("filter-client"),
  filterStatus: document.getElementById("filter-status"),
  filterPriority: document.getElementById("filter-priority"),
  filterType: document.getElementById("filter-type"),
  groupSwitcher: document.getElementById("group-switcher"),
  sortSelect: document.getElementById("sort-select"),
  bulkGroupActions: document.getElementById("bulk-group-actions"),
  expandAllBtn: document.getElementById("expand-all-btn"),
  collapseAllBtn: document.getElementById("collapse-all-btn"),
  activeChips: document.getElementById("active-chips"),
  workList: document.getElementById("work-list"),
  drawer: document.getElementById("detail-drawer"),
  drawerContent: document.getElementById("drawer-content"),
  toast: document.getElementById("toast"),
};

function initStaticIcons() {
  els.mobileMenuBtn.innerHTML = icon("menu");
  els.sidebarClose.innerHTML = icon("close");
  els.searchIcon.innerHTML = icon("search");
  els.searchClear.innerHTML = icon("close");
  updateThemeButton();
}

function updateThemeButton() {
  const isDark = appState.theme === "dark";
  els.themeToggle.setAttribute("aria-pressed", String(isDark));
  els.themeToggle.innerHTML = `${icon(isDark ? "sun" : "moon")}<span class="theme-label">${isDark ? "Light" : "Dark"}</span>`;
  els.themeToggle.title = isDark ? "Switch to light theme" : "Switch to dark theme";
}

function showToast(message) {
  els.toast.textContent = message;
  els.toast.hidden = false;
  clearTimeout(appState.toastTimer);
  appState.toastTimer = setTimeout(() => {
    els.toast.hidden = true;
  }, 2200);
}

function openMobileSidebar() {
  els.sidebar.classList.add("is-open");
  els.sidebarBackdrop.hidden = false;
  els.mobileMenuBtn.setAttribute("aria-expanded", "true");
  els.sidebarClose.focus();
}

function closeMobileSidebar() {
  els.sidebar.classList.remove("is-open");
  els.sidebarBackdrop.hidden = true;
  els.mobileMenuBtn.setAttribute("aria-expanded", "false");
}

function getActiveDatasetItems() {
  if (!appState.studio) return [];
  const { mode } = appState.filters;
  if (mode === "empty") return [];

  const rawItems =
    mode === "overloaded"
      ? buildOverloadedItems(appState.studio.baseItems, appState.studio.today, 5)
      : appState.studio.baseItems;

  return rawItems.map((raw) => {
    const patch = appState.overrides.get(raw.id);
    const merged = patch ? { ...raw, ...patch } : raw;
    return enrichItem(merged, appState.studio.today, appState.studio.peopleMap);
  });
}

function renderAll() {
  const { filters, studio } = appState;
  writeFiltersToUrl(filters);

  els.headerModeSwitcher.innerHTML = renderModeButtons(filters.mode, true);
  els.sidebarModeSwitcher.innerHTML = renderModeButtons(filters.mode, true);
  els.groupSwitcher.innerHTML = renderGroupButtons(filters.groupBy);
  els.sortSelect.value = filters.sortBy;
  els.searchInput.value = filters.q;
  els.searchClear.hidden = filters.q === "";

  if (appState.error) {
    els.subtitle.textContent = "Unable to load data";
    els.triageStrip.hidden = true;
    els.workloadStrip.hidden = true;
    els.workList.innerHTML = renderEmptyState("error", appState.error);
    return;
  }
  if (!studio) return;

  const allItems = getActiveDatasetItems();
  const types = [...new Set(studio.baseItems.map((i) => i.type))].sort();

  // Sidebar navigation always shows full dataset counts
  const nav = renderSidebarNav(allItems, studio.people, studio.clientOrder, filters);
  els.scopeLinks.innerHTML = nav.scopeHtml;
  els.clientLinks.innerHTML = nav.clientsHtml;
  els.teamLinks.innerHTML = nav.teamHtml;

  // Dynamic header title & metadata
  const activeScopeTitle =
    filters.client !== "all"
      ? filters.client
      : filters.owner !== "all"
        ? studio.peopleMap[filters.owner]?.name || filters.owner
        : SCOPE_META[filters.scope]?.label || "All work";
  els.pageTitle.textContent = activeScopeTitle;

  const scopedItems = applyBaseScope(allItems, filters);
  const triageCounts = computeTriageCounts(scopedItems);
  const filteredItems = applyBucketAndStatus(scopedItems, filters);
  const sortedItems = sortItems(filteredItems, filters.sortBy);

  const scopedClients = new Set(scopedItems.map((i) => i.client)).size;
  if (filters.mode === "empty") {
    els.subtitle.textContent = `${formatLongDate(studio.today)} · No items loaded`;
  } else if (filters.client !== "all") {
    els.subtitle.textContent = `${formatLongDate(studio.today)} · ${triageCounts.open} open · ${triageCounts.done} done`;
  } else if (filters.owner !== "all") {
    const role = studio.peopleMap[filters.owner]?.role;
    const rolePrefix = role ? `${role} · ` : "";
    els.subtitle.textContent = `${rolePrefix}${triageCounts.open} open · ${triageCounts.done} done across ${scopedClients} ${scopedClients === 1 ? "client" : "clients"}`;
  } else {
    els.subtitle.textContent = `${formatLongDate(studio.today)} · ${triageCounts.open} open · ${triageCounts.done} done across ${scopedClients} ${scopedClients === 1 ? "client" : "clients"}`;
  }

  // Overloaded / edited banner
  const editCount = appState.overrides.size;
  if (filters.mode === "empty") {
    els.modeBanner.hidden = true;
    els.modeBanner.innerHTML = "";
  } else if (filters.mode === "overloaded") {
    els.modeBanner.hidden = false;
    els.modeBanner.innerHTML = `
      <span class="mode-banner-text">${icon("layers")}<span><strong>Overloaded state (5×):</strong> Showing ${allItems.length} generated items. Groups cap at ${GROUP_PAGE_SIZE} rows for fast scanning.</span></span>
      <button type="button" class="mode-banner-btn" data-mode="normal">Back to 50</button>`;
  } else if (editCount > 0) {
    els.modeBanner.hidden = false;
    els.modeBanner.innerHTML = `
      <span class="mode-banner-text">${icon("check")}<span>${editCount} session ${editCount === 1 ? "edit" : "edits"} applied locally. Refresh or reset to restore original JSON.</span></span>
      <button type="button" class="mode-banner-btn" data-reset-edits="true">Reset edits</button>`;
  } else {
    els.modeBanner.hidden = true;
    els.modeBanner.innerHTML = "";
  }

  // Triage strip & team workload strip
  els.triageStrip.hidden = false;
  els.workloadStrip.hidden = filters.mode === "empty";
  els.triageStrip.innerHTML = renderTriageStrip(triageCounts, filters.bucket);
  els.workloadStrip.innerHTML = renderWorkloadStrip(allItems, studio.people, filters.owner);

  // Select options
  const selectOpts = renderFilterSelectOptions(studio.clientOrder, types, filters, studio.peopleMap);
  els.filterClient.innerHTML = selectOpts.clientOpts;
  els.filterStatus.innerHTML = selectOpts.statusOpts;
  els.filterPriority.innerHTML = selectOpts.priorityOpts;
  els.filterType.innerHTML = selectOpts.typeOpts;

  // Active chips
  const chipsHtml = renderActiveChips(filters, studio.peopleMap);
  els.activeChips.innerHTML = chipsHtml;
  els.activeChips.hidden = !chipsHtml;

  // Empty dataset state
  if (filters.mode === "empty" || allItems.length === 0) {
    els.bulkGroupActions.hidden = true;
    els.workList.innerHTML = renderEmptyState("dataset-empty");
    appState.visibleOrder = [];
    if (els.drawer.open) closeDrawer();
    return;
  }

  // Filtered-empty state
  if (sortedItems.length === 0) {
    els.bulkGroupActions.hidden = true;
    const hint = hasActiveFacetFilters(filters)
      ? "No jobs match your current filters. Clear a filter or reset all to see every item."
      : "No items in this view.";
    els.workList.innerHTML = renderEmptyState("filtered-empty", hint);
    appState.visibleOrder = [];
    if (els.drawer.open) closeDrawer();
    return;
  }

  // Build groups and sync default collapsed states (only once per group unless user clicked)
  const groups = buildGroups(sortedItems, filters.groupBy, studio.peopleMap, studio.clientOrder, filters);
  appState.currentGroupIds = groups.map((g) => g.id);

  const effectiveCollapsed = new Set();
  for (const g of groups) {
    if (appState.userToggledGroups.has(g.id)) {
      if (appState.collapsedGroups.has(g.id)) effectiveCollapsed.add(g.id);
    } else if (g.defaultCollapsed) {
      effectiveCollapsed.add(g.id);
    }
  }
  appState.collapsedGroups = effectiveCollapsed;

  // Flatten visible order for drawer prev/next navigation
  appState.visibleOrder = groups.flatMap((g) => g.items.map((i) => i.id));
  els.bulkGroupActions.hidden = filters.groupBy === "none" || groups.length <= 1;

  els.workList.innerHTML = renderWorkGroups(
    groups,
    appState.collapsedGroups,
    appState.expandedCaps,
    appState.selectedId
  );

  // Keep drawer synced if open
  if (els.drawer.open && appState.selectedId) {
    const found = allItems.find((i) => i.id === appState.selectedId);
    if (found) {
      renderDrawerFor(found, allItems);
    } else {
      closeDrawer();
    }
  }
}

function renderDrawerFor(item, allItems) {
  const idx = appState.visibleOrder.indexOf(item.id);
  const safeIdx = idx >= 0 ? idx : 0;
  els.drawerContent.innerHTML = renderDetailDrawer(
    item,
    allItems,
    appState.studio.today,
    safeIdx,
    Math.max(1, appState.visibleOrder.length),
    appState.overrides.has(item.id)
  );
}

function openDrawer(itemId) {
  const allItems = getActiveDatasetItems();
  const item = allItems.find((i) => i.id === itemId);
  if (!item) return;

  appState.selectedId = itemId;
  renderDrawerFor(item, allItems);
  if (!els.drawer.open) {
    els.drawer.showModal();
  }
  // Highlight selected row in list
  document.querySelectorAll(".work-row.is-selected").forEach((el) => el.classList.remove("is-selected"));
  const rowEl = document.querySelector(`.work-row[data-item-id="${CSS.escape(itemId)}"]`);
  if (rowEl) rowEl.classList.add("is-selected");
}

function closeDrawer() {
  const prevId = appState.selectedId;
  appState.selectedId = null;
  if (els.drawer.open) els.drawer.close();
  document.querySelectorAll(".work-row.is-selected").forEach((el) => el.classList.remove("is-selected"));
  if (prevId) {
    const rowEl = document.querySelector(`.work-row[data-item-id="${CSS.escape(prevId)}"]`);
    if (rowEl) rowEl.focus();
  }
}

function navigateDrawer(delta) {
  if (!appState.selectedId || appState.visibleOrder.length === 0) return;
  const idx = appState.visibleOrder.indexOf(appState.selectedId);
  const nextIdx = idx + delta;
  if (nextIdx >= 0 && nextIdx < appState.visibleOrder.length) {
    openDrawer(appState.visibleOrder[nextIdx]);
  }
}

function setFilter(patch) {
  Object.assign(appState.filters, patch);
  renderAll();
}

function resetAllFilters() {
  const keepMode = appState.filters.mode;
  const keepGroup = appState.filters.groupBy;
  appState.filters = { ...DEFAULT_FILTERS, mode: keepMode, groupBy: keepGroup };
  appState.userToggledGroups.clear();
  appState.expandedCaps.clear();
  renderAll();
}

function bindEvents() {
  // Theme toggle
  els.themeToggle.addEventListener("click", () => {
    appState.theme = appState.theme === "dark" ? "light" : "dark";
    applyTheme(appState.theme);
    updateThemeButton();
  });

  // Mobile sidebar drawer
  els.mobileMenuBtn.addEventListener("click", openMobileSidebar);
  els.sidebarClose.addEventListener("click", closeMobileSidebar);
  els.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

  // Delegated click handler for interactive buttons and rows
  document.addEventListener("click", (e) => {
    const target = e.target;

    // Mode switchers
    const modeBtn = target.closest("[data-mode]");
    if (modeBtn) {
      appState.filters.mode = modeBtn.dataset.mode;
      appState.userToggledGroups.clear();
      appState.expandedCaps.clear();
      if (appState.filters.mode === "overloaded") {
        // Keep everything crisp on 5x switch
        appState.filters.bucket = "all";
      }
      closeMobileSidebar();
      renderAll();
      return;
    }

    // Group switcher
    const groupBtn = target.closest("[data-group]");
    if (groupBtn) {
      appState.filters.groupBy = groupBtn.dataset.group;
      appState.userToggledGroups.clear();
      renderAll();
      return;
    }

    // Sidebar scope links
    const scopeBtn = target.closest("[data-scope]");
    if (scopeBtn) {
      setFilter({ scope: scopeBtn.dataset.scope, client: "all", owner: "all", bucket: "all" });
      closeMobileSidebar();
      return;
    }

    // Sidebar client links
    const clientBtn = target.closest("[data-client]");
    if (clientBtn) {
      const nextClient = appState.filters.client === clientBtn.dataset.client ? "all" : clientBtn.dataset.client;
      setFilter({ client: nextClient, bucket: "all" });
      closeMobileSidebar();
      return;
    }

    // Sidebar team links & workload strip pills
    const ownerBtn = target.closest("[data-owner], [data-owner-pill]");
    if (ownerBtn) {
      const initials = ownerBtn.dataset.owner || ownerBtn.dataset.ownerPill;
      const nextOwner = appState.filters.owner === initials ? "all" : initials;
      setFilter({ owner: nextOwner });
      closeMobileSidebar();
      return;
    }

    // Triage strip bucket toggle
    const bucketBtn = target.closest("[data-bucket]");
    if (bucketBtn) {
      const bucket = bucketBtn.dataset.bucket;
      setFilter({ bucket: appState.filters.bucket === bucket ? "all" : bucket });
      return;
    }

    // Remove individual filter chip
    const clearChip = target.closest("[data-clear-filter]");
    if (clearChip) {
      const key = clearChip.dataset.clearFilter;
      setFilter({ [key]: DEFAULT_FILTERS[key] });
      return;
    }

    // Reset all filters
    if (target.closest("[data-reset-all]")) {
      resetAllFilters();
      return;
    }

    // Reset session edits
    if (target.closest("[data-reset-edits]")) {
      appState.overrides.clear();
      showToast("Restored original dataset values");
      renderAll();
      return;
    }

    // Retry fetch
    if (target.closest("[data-retry]")) {
      bootstrap();
      return;
    }

    // Group expand / collapse toggle
    const toggleGroupBtn = target.closest("[data-toggle-group]");
    if (toggleGroupBtn) {
      const groupId = toggleGroupBtn.dataset.toggleGroup;
      appState.userToggledGroups.add(groupId);
      if (appState.collapsedGroups.has(groupId)) {
        appState.collapsedGroups.delete(groupId);
      } else {
        appState.collapsedGroups.add(groupId);
      }
      renderAll();
      return;
    }

    // Pagination inside groups (for 5x overloaded state)
    const moreBtn = target.closest("[data-show-more]");
    if (moreBtn) {
      const groupId = moreBtn.dataset.showMore;
      const step = Number(moreBtn.dataset.step) || GROUP_PAGE_SIZE;
      const current = appState.expandedCaps.get(groupId) || GROUP_PAGE_SIZE;
      appState.expandedCaps.set(groupId, current + step);
      renderAll();
      return;
    }

    const showAllBtn = target.closest("[data-show-all]");
    if (showAllBtn) {
      const groupId = showAllBtn.dataset.showAll;
      const total = Number(showAllBtn.dataset.total) || 500;
      appState.expandedCaps.set(groupId, total);
      renderAll();
      return;
    }

    // Open work item detail drawer
    const rowEl = target.closest(".work-row[data-item-id]");
    if (rowEl) {
      openDrawer(rowEl.dataset.itemId);
      return;
    }

    // Drawer controls
    if (target.closest("[data-drawer-close]")) {
      closeDrawer();
      return;
    }
    if (target.closest("[data-drawer-prev]")) {
      navigateDrawer(-1);
      return;
    }
    if (target.closest("[data-drawer-next]")) {
      navigateDrawer(1);
      return;
    }

    const copyBtn = target.closest("[data-copy-id]");
    if (copyBtn) {
      const id = copyBtn.dataset.copyId;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(id).then(() => showToast(`Copied ${id}`)).catch(() => showToast(id));
      } else {
        showToast(id);
      }
      return;
    }

    const openSiblingBtn = target.closest("[data-open-item]");
    if (openSiblingBtn) {
      openDrawer(openSiblingBtn.dataset.openItem);
      return;
    }

    const filterClientBtn = target.closest("[data-drawer-filter-client]");
    if (filterClientBtn) {
      setFilter({ client: filterClientBtn.dataset.drawerFilterClient, bucket: "all" });
      closeDrawer();
      return;
    }

    const filterTypeBtn = target.closest("[data-drawer-filter-type]");
    if (filterTypeBtn) {
      setFilter({ type: filterTypeBtn.dataset.drawerFilterType, bucket: "all" });
      closeDrawer();
      return;
    }

    const filterOwnerBtn = target.closest("[data-drawer-filter-owner]");
    if (filterOwnerBtn) {
      setFilter({ owner: filterOwnerBtn.dataset.drawerFilterOwner, bucket: "all" });
      closeDrawer();
      return;
    }

    const revertBtn = target.closest("[data-revert-item]");
    if (revertBtn) {
      appState.overrides.delete(revertBtn.dataset.revertItem);
      showToast(`Reverted ${revertBtn.dataset.revertItem}`);
      renderAll();
      return;
    }
  });

  // Close drawer on backdrop click
  els.drawer.addEventListener("click", (e) => {
    if (e.target === els.drawer) {
      closeDrawer();
    }
  });

  // Handle native Escape close on <dialog>
  els.drawer.addEventListener("cancel", (e) => {
    e.preventDefault();
    closeDrawer();
  });

  // Session-only status & priority edits in drawer
  els.drawerContent.addEventListener("change", (e) => {
    const field = e.target.dataset.editField;
    if (!field || !appState.selectedId) return;
    const prev = appState.overrides.get(appState.selectedId) || {};
    appState.overrides.set(appState.selectedId, { ...prev, [field]: e.target.value });
    showToast(`Updated ${appState.selectedId} (${field})`);
    renderAll();
  });

  // Search input
  let searchTimer;
  els.searchInput.addEventListener("input", () => {
    clearTimeout(searchTimer);
    els.searchClear.hidden = els.searchInput.value === "";
    searchTimer = setTimeout(() => {
      appState.filters.q = els.searchInput.value;
      renderAll();
    }, 90);
  });

  els.searchClear.addEventListener("click", () => {
    els.searchInput.value = "";
    els.searchClear.hidden = true;
    appState.filters.q = "";
    renderAll();
    els.searchInput.focus();
  });

  // Filter dropdowns
  els.filterClient.addEventListener("change", () => setFilter({ client: els.filterClient.value }));
  els.filterStatus.addEventListener("change", () => setFilter({ status: els.filterStatus.value, bucket: "all" }));
  els.filterPriority.addEventListener("change", () => setFilter({ priority: els.filterPriority.value }));
  els.filterType.addEventListener("change", () => setFilter({ type: els.filterType.value }));
  els.sortSelect.addEventListener("change", () => setFilter({ sortBy: els.sortSelect.value }));

  // Bulk expand / collapse
  els.expandAllBtn.addEventListener("click", () => {
    for (const id of appState.currentGroupIds || []) {
      appState.userToggledGroups.add(id);
      appState.collapsedGroups.delete(id);
    }
    renderAll();
  });

  els.collapseAllBtn.addEventListener("click", () => {
    for (const id of appState.currentGroupIds || []) {
      appState.userToggledGroups.add(id);
      appState.collapsedGroups.add(id);
    }
    renderAll();
  });

  // Keyboard support: Enter/Space on rows, `/` to focus search, Esc/Arrows in drawer
  document.addEventListener("keydown", (e) => {
    const rowEl = e.target.closest?.(".work-row[data-item-id]");
    if (rowEl && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      openDrawer(rowEl.dataset.itemId);
      return;
    }

    if (e.key === "/" && !els.drawer.open && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
      e.preventDefault();
      els.searchInput.focus();
      return;
    }

    if (e.key === "Escape" && els.sidebar.classList.contains("is-open")) {
      closeMobileSidebar();
      return;
    }

    if (els.drawer.open && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName)) {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        navigateDrawer(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        navigateDrawer(1);
      }
    }
  });
}

async function bootstrap() {
  appState.error = null;
  try {
    appState.studio = await loadStudioData();
    renderAll();
  } catch (err) {
    appState.error = err.message || String(err);
    renderAll();
  }
}

initStaticIcons();
bindEvents();
bootstrap();
