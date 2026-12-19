// Uniform-stroke inline SVG icon set (16px viewBox, stroke 1.6).
// Keeps status recognition distinct by shape as well as color.

const PATHS = {
  blocked: `<circle cx="8" cy="8" r="6"/><path d="M3.75 3.75l8.5 8.5"/>`,
  review: `<path d="M1.75 8S4.25 3.5 8 3.5 14.25 8 14.25 8 11.75 12.5 8 12.5 1.75 8 1.75 8z"/><circle cx="8" cy="8" r="1.9"/>`,
  in_progress: `<circle cx="8" cy="8" r="6"/><path d="M8 2a6 6 0 0 1 0 12z" fill="currentColor" stroke="none"/>`,
  todo: `<circle cx="8" cy="8" r="5.75" stroke-dasharray="2.4 2"/>`,
  done: `<circle cx="8" cy="8" r="6"/><path d="M5.3 8.2l1.85 1.85 3.6-3.9"/>`,
  alert: `<path d="M8 2.2L14 13H2L8 2.2z"/><path d="M8 6.4v3"/><circle cx="8" cy="11.2" r="0.6" fill="currentColor" stroke="none"/>`,
  today: `<circle cx="8" cy="8" r="6"/><circle cx="8" cy="8" r="2" fill="currentColor" stroke="none"/>`,
  calendar: `<rect x="2.2" y="3.2" width="11.6" height="10.6" rx="1.6"/><path d="M2.2 6.5h11.6M5.4 1.8v2.4M10.6 1.8v2.4"/>`,
  clock: `<circle cx="8" cy="8" r="6"/><path d="M8 4.6V8l2.3 1.4"/>`,
  urgent: `<path d="M3 10.2l5-5 5 5"/><path d="M3 6.2l5-5 5 5"/>`,
  high: `<path d="M3 9.8l5-5 5 5"/>`,
  search: `<circle cx="7.2" cy="7.2" r="4.8"/><path d="M10.9 10.9l3 3"/>`,
  close: `<path d="M4 4l8 8M12 4l-8 8"/>`,
  chevronDown: `<path d="M4 6l4 4 4-4"/>`,
  chevronRight: `<path d="M6 4l4 4-4 4"/>`,
  chevronLeft: `<path d="M10 4l-4 4 4 4"/>`,
  menu: `<path d="M2.5 4.2h11M2.5 8h11M2.5 11.8h11"/>`,
  sun: `<circle cx="8" cy="8" r="3"/><path d="M8 1.6v1.5M8 12.9v1.5M1.6 8h1.5M12.9 8h1.5M3.5 3.5l1.1 1.1M11.4 11.4l1.1 1.1M12.5 3.5l-1.1 1.1M4.6 11.4l-1.1 1.1"/>`,
  moon: `<path d="M13.2 9.6A5.6 5.6 0 0 1 6.4 2.8 5.6 5.6 0 1 0 13.2 9.6z"/>`,
  copy: `<rect x="5.4" y="5.4" width="8" height="8" rx="1.2"/><path d="M10.6 5.4V3.8a1.2 1.2 0 0 0-1.2-1.2H3.8a1.2 1.2 0 0 0-1.2 1.2v5.6a1.2 1.2 0 0 0 1.2 1.2h1.6"/>`,
  check: `<path d="M3.2 8.4l3.1 3.1 6.5-6.9"/>`,
  layers: `<path d="M8 2.2l6 3.1-6 3.1-6-3.1 6-3.1z"/><path d="M2 8.3l6 3.1 6-3.1"/><path d="M2 11.4l6 3.1 6-3.1"/>`,
  inbox: `<path d="M2.2 9.4l1.6-5.2A1.2 1.2 0 0 1 5 3.3h6a1.2 1.2 0 0 1 1.2.9l1.6 5.2v3.2a1.2 1.2 0 0 1-1.2 1.2H3.4a1.2 1.2 0 0 1-1.2-1.2V9.4z"/><path d="M2.2 9.4h3.5l1 1.6h2.6l1-1.6h3.5"/>`,
  reset: `<path d="M2.8 8a5.2 5.2 0 1 0 1.4-3.5L2.8 6"/><path d="M2.8 2.8V6H6"/>`,
  sliders: `<path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11"/><circle cx="5.5" cy="4.5" r="1.4" fill="var(--surface, #fff)"/><circle cx="10.5" cy="8" r="1.4" fill="var(--surface, #fff)"/><circle cx="6.5" cy="11.5" r="1.4" fill="var(--surface, #fff)"/>`,
  warning: `<circle cx="8" cy="8" r="6"/><path d="M8 4.8v3.7"/><circle cx="8" cy="11.1" r="0.65" fill="currentColor" stroke="none"/>`,
  list: `<path d="M5.2 4h8.3M5.2 8h8.3M5.2 12h8.3"/><circle cx="2.7" cy="4" r="0.8" fill="currentColor" stroke="none"/><circle cx="2.7" cy="8" r="0.8" fill="currentColor" stroke="none"/><circle cx="2.7" cy="12" r="0.8" fill="currentColor" stroke="none"/>`,
};

export function icon(name, className = "") {
  const inner = PATHS[name] || "";
  const cls = className ? ` class="icon ${className}"` : ` class="icon"`;
  return `<svg${cls} viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;
}

export function statusIconName(status) {
  if (status === "client_review") return "review";
  if (status === "blocked") return "blocked";
  if (status === "in_progress") return "in_progress";
  if (status === "done") return "done";
  return "todo";
}
