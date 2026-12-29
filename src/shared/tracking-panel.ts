import type { LibraryStatus } from "./library-status";
import { episodeText, type EpisodeRef } from "./tracking";

/** What the tracking panel knows about the viewer and one title. */
export type PanelState = {
  isShow: boolean;
  status: LibraryStatus | null;
  watchedCount: number;
  episodeTotal: number | null;
  nextEpisode: EpisodeRef | null;
  canLogEpisode: boolean;
  moviePlays: number;
  /** The viewer's calendar day, YYYY-MM-DD; null when no play is dated. */
  lastWatchedOn: string | null;
  score: number | null;
  hasNote: boolean;
};

export type PanelEvent =
  | { type: "log" }
  | { type: "setStatus"; status: LibraryStatus }
  | { type: "writeNote" }
  | { type: "remove" };

type PanelConfirm = { question: string; yes: string; danger: boolean };

type PanelAction = { label: string; event: PanelEvent; confirm?: PanelConfirm };

type PanelView = {
  /** Where the viewer is with the title; null before it is in the library. */
  stateLine: string | null;
  /** The one next step, or null when there is none. */
  primaryLabel: string | null;
  showRating: boolean;
  /** The quiet text actions under the hairline. */
  actions: PanelAction[];
};

const dayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const yearDayFormat = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

// `day` is already the viewer's calendar day. Reading it at UTC midnight gives
// the same text on the Worker and in the browser.
function dayText(day: string, now: Date): string {
  const at = new Date(`${day}T00:00:00Z`);
  const sameYear = at.getUTCFullYear() === now.getUTCFullYear();
  return (sameYear ? dayFormat : yearDayFormat).format(at).toLowerCase();
}

const isShelved = (s: PanelState) => s.status === "paused" || s.status === "dropped";

function progressText(s: PanelState): string {
  return s.episodeTotal === null
    ? `${s.watchedCount} watched`
    : `${s.watchedCount} / ${s.episodeTotal}`;
}

function movieWatchedText(s: PanelState, now: Date): string {
  const plays = s.moviePlays;
  const times = plays === 1 ? "watched" : plays === 2 ? "watched twice" : `watched ${plays} times`;
  if (s.lastWatchedOn === null) return times;
  const day = dayText(s.lastWatchedOn, now);
  return plays === 1 ? `${times} · ${day}` : `${times} · last ${day}`;
}

function showStateText(s: PanelState): string {
  if (s.status === "completed" && !s.canLogEpisode) {
    return s.episodeTotal === null ? "watched all" : `watched all ${s.episodeTotal}`;
  }
  if (s.watchedCount === 0) return "want to watch";
  const next = s.nextEpisode ? ` · next ${episodeText(s.nextEpisode)}` : "";
  return `${progressText(s)}${next}`;
}

function stateLine(s: PanelState, now: Date): string | null {
  if (s.status === null) return null;
  if (isShelved(s)) {
    return s.isShow && s.watchedCount > 0 ? `${s.status} · ${progressText(s)}` : s.status;
  }
  if (s.isShow) return showStateText(s);
  return s.moviePlays > 0 ? movieWatchedText(s, now) : "want to watch";
}

function primaryLabel(s: PanelState): string | null {
  if (s.isShow) {
    if (!s.canLogEpisode) return null;
    return s.nextEpisode ? `watched ${episodeText(s.nextEpisode)}` : "watched an episode";
  }
  return s.moviePlays > 0 && !isShelved(s) ? null : "i watched it";
}

// Remove wipes watches and "watched all" logs many episodes at once, so both
// confirm; every other action is one tap.
function removeQuestion(s: PanelState): string {
  const lost = [playsText(s), s.hasNote ? "its note" : null].filter((part) => part !== null);
  if (lost.length === 0) return "remove it from your library?";
  return lost.length === 1 ? `remove it and ${lost[0]}?` : `remove it, ${lost.join(" and ")}?`;
}

/** The plays that go with the title, or null when it has none. */
function playsText(s: PanelState): string | null {
  if (s.isShow) {
    if (s.watchedCount === 0) return null;
    return `${s.watchedCount} watched ${s.watchedCount === 1 ? "episode" : "episodes"}`;
  }
  if (s.moviePlays === 0) return null;
  return s.moviePlays === 1 ? "its watch" : `${s.moviePlays} watches`;
}

function watchedAllAction(s: PanelState): PanelAction {
  const action: PanelAction = {
    label: "watched all",
    event: { type: "setStatus", status: "completed" },
  };
  const remaining = s.episodeTotal === null ? null : s.episodeTotal - s.watchedCount;
  if (remaining !== null && remaining <= 1) return action;
  const question =
    remaining === null ? "mark every episode watched?" : `mark the other ${remaining} watched?`;
  return { ...action, confirm: { question, yes: "yes, all", danger: false } };
}

function setStatus(label: string, status: LibraryStatus): PanelAction {
  return { label, event: { type: "setStatus", status } };
}

function stepActions(s: PanelState): PanelAction[] {
  if (isShelved(s)) return [setStatus("resume", s.watchedCount > 0 ? "watching" : "planned")];
  if (!s.isShow) {
    return s.moviePlays > 0 ? [{ label: "watched again", event: { type: "log" } }] : [];
  }
  if (!s.canLogEpisode) return [];
  const midway =
    s.watchedCount > 0 ? [setStatus("pause", "paused"), setStatus("drop", "dropped")] : [];
  return [...midway, watchedAllAction(s)];
}

function quietActions(s: PanelState): PanelAction[] {
  if (s.status === null) return [];
  const remove: PanelAction = {
    label: "remove",
    event: { type: "remove" },
    confirm: { question: removeQuestion(s), yes: "yes, remove", danger: true },
  };
  const writeNote: PanelAction = {
    label: s.hasNote ? "edit note" : "add a note",
    event: { type: "writeNote" },
  };
  return [...stepActions(s), writeNote, remove];
}

export function trackingPanelView(s: PanelState, now = new Date()): PanelView {
  return {
    stateLine: stateLine(s, now),
    primaryLabel: primaryLabel(s),
    showRating: s.status !== null && (s.watchedCount > 0 || s.moviePlays > 0 || s.score !== null),
    actions: quietActions(s),
  };
}
