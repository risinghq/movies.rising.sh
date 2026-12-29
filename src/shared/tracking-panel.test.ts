import { describe, expect, it } from "vite-plus/test";
import { trackingPanelView, type PanelState } from "./tracking-panel";

const now = new Date("2026-12-02T12:00:00Z");

const untracked: PanelState = {
  isShow: false,
  status: null,
  watchedCount: 0,
  episodeTotal: null,
  nextEpisode: null,
  canLogEpisode: true,
  moviePlays: 0,
  lastWatchedOn: null,
  score: null,
  hasNote: false,
};

const showMidway: PanelState = {
  ...untracked,
  isShow: true,
  status: "watching",
  watchedCount: 1,
  episodeTotal: 40,
  nextEpisode: { seasonNumber: 1, episodeNumber: 2 },
};

const view = (state: PanelState) => trackingPanelView(state, now);

describe("trackingPanelView", () => {
  it.each([
    ["untracked title", untracked, [], "i watched it", null],
    [
      "planned movie",
      { ...untracked, status: "planned" as const },
      ["add a note", "remove"],
      "i watched it",
      "want to watch",
    ],
    [
      "watched movie",
      {
        ...untracked,
        status: "completed" as const,
        moviePlays: 2,
        lastWatchedOn: "2026-11-28",
      },
      ["watched again", "add a note", "remove"],
      null,
      "watched twice · last 28 nov",
    ],
    [
      "show midway",
      showMidway,
      ["pause", "drop", "watched all", "add a note", "remove"],
      "watched s1 e2",
      "1 / 40 · next s1 e2",
    ],
    [
      "planned show",
      { ...showMidway, status: "planned" as const, watchedCount: 0 },
      ["watched all", "add a note", "remove"],
      "watched s1 e2",
      "want to watch",
    ],
    [
      "finished show",
      {
        ...showMidway,
        status: "completed" as const,
        watchedCount: 40,
        nextEpisode: null,
        canLogEpisode: false,
      },
      ["add a note", "remove"],
      null,
      "watched all 40",
    ],
    [
      "paused show",
      { ...showMidway, status: "paused" as const },
      ["resume", "add a note", "remove"],
      "watched s1 e2",
      "paused · 1 / 40",
    ],
  ])("%s", (_, state, actions, primary, line) => {
    const v = view(state);
    expect(v.actions.map((a) => a.label)).toEqual(actions);
    expect(v.primaryLabel).toBe(primary);
    expect(v.stateLine).toBe(line);
  });

  it("resumes a shelved title to where the viewer left it", () => {
    const resume = (state: PanelState) =>
      view(state).actions.find((a) => a.label === "resume")?.event;
    expect(resume({ ...showMidway, status: "dropped" })).toEqual({
      type: "setStatus",
      status: "watching",
    });
    expect(resume({ ...showMidway, status: "paused", watchedCount: 0 })).toEqual({
      type: "setStatus",
      status: "planned",
    });
  });

  it("asks before marking many episodes watched, but not the last one", () => {
    const watchedAll = (state: PanelState) =>
      view(state).actions.find((a) => a.label === "watched all");
    expect(watchedAll(showMidway)?.confirm?.question).toBe("mark the other 39 watched?");
    expect(watchedAll({ ...showMidway, episodeTotal: null })?.confirm?.question).toBe(
      "mark every episode watched?",
    );
    expect(watchedAll({ ...showMidway, watchedCount: 39 })?.confirm).toBeUndefined();
  });

  it("names what remove wipes", () => {
    const question = (state: PanelState) =>
      view(state).actions.find((a) => a.label === "remove")?.confirm?.question;
    expect(question({ ...showMidway, watchedCount: 40 })).toBe(
      "remove it and 40 watched episodes?",
    );
    expect(question({ ...showMidway, watchedCount: 1 })).toBe("remove it and 1 watched episode?");
    expect(question({ ...untracked, status: "completed", moviePlays: 1 })).toBe(
      "remove it and its watch?",
    );
    expect(question({ ...untracked, status: "planned", hasNote: true })).toBe(
      "remove it and its note?",
    );
    expect(question({ ...showMidway, watchedCount: 2, hasNote: true })).toBe(
      "remove it, 2 watched episodes and its note?",
    );
    expect(question({ ...untracked, status: "planned" })).toBe("remove it from your library?");
  });

  it("offers a rating once the viewer has watched or rated", () => {
    expect(view({ ...untracked, status: "planned" }).showRating).toBe(false);
    expect(view({ ...untracked, status: "planned", score: 70 }).showRating).toBe(true);
    expect(view(showMidway).showRating).toBe(true);
  });
});
