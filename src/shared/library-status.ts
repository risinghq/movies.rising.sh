export const LIBRARY_STATUSES = ["planned", "watching", "completed", "paused", "dropped"] as const;

export type LibraryStatus = (typeof LIBRARY_STATUSES)[number];

const LABELS: Record<LibraryStatus, string> = {
  planned: "to watch",
  watching: "watching",
  completed: "watched",
  paused: "paused",
  dropped: "dropped",
};

/** The word people read for a status. */
export const statusLabel = (status: LibraryStatus): string => LABELS[status];

export function parseLibraryStatus(value: unknown): LibraryStatus | null {
  return LIBRARY_STATUSES.find((status) => status === value) ?? null;
}

export type StatusProgress = { complete: boolean; watchedCount: number };

// Single owner for displayed library status.
export function resolveStatus(filed: LibraryStatus, progress: StatusProgress): LibraryStatus {
  if (filed === "dropped") return "dropped";
  if (filed === "paused") return "paused";
  if (progress.complete) return "completed";
  if (filed === "completed") return "completed";
  if (progress.watchedCount > 0) return "watching";
  return filed;
}

// UnoCSS scans this .ts file only because of the marker below, and only
// literal class names: a template string like `bg-status-${s}` generates no CSS.
// @unocss-include
const STATUS_BG: Record<LibraryStatus, string> = {
  planned: "bg-status-planned",
  watching: "bg-status-watching",
  completed: "bg-status-completed",
  paused: "bg-status-paused",
  dropped: "bg-status-dropped",
};

/** The shape of each status. `StatusMark` gives it the colour. */
export const STATUS_ICONS: Record<LibraryStatus, string> = {
  planned: "i-lucide:circle-dashed",
  watching: "i-lucide:circle-play",
  completed: "i-lucide:circle-check",
  paused: "i-lucide:circle-pause",
  dropped: "i-lucide:circle-x",
};

export const statusBg = (status: LibraryStatus): string => STATUS_BG[status];
