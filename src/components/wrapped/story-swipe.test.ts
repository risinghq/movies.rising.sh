import { describe, expect, it } from "vite-plus/test";
import { stepOfRelease } from "./story-swipe";

const WIDTH = 400;

describe("stepOfRelease", () => {
  it("steps after a slow drag across a quarter of the screen", () => {
    const resting = [{ x: 200, at: 900 }];
    expect(stepOfRelease(-120, WIDTH, resting)).toBe(1);
    expect(stepOfRelease(120, WIDTH, resting)).toBe(-1);
  });

  it("steps after a short flick", () => {
    const flick = [
      { x: 300, at: 0 },
      { x: 250, at: 60 },
    ];
    expect(stepOfRelease(-50, WIDTH, flick)).toBe(1);
  });

  it("stays after a short slow drag, or one flicked back", () => {
    const slow = [
      { x: 300, at: 0 },
      { x: 290, at: 90 },
    ];
    const back = [
      { x: 200, at: 0 },
      { x: 250, at: 60 },
    ];
    expect(stepOfRelease(-50, WIDTH, slow)).toBeNull();
    expect(stepOfRelease(-50, WIDTH, back)).toBeNull();
    expect(stepOfRelease(-50, WIDTH, [])).toBeNull();
  });
});
