import type { VaporComponent } from "vue";

export type Boundary = {
  /** How many layouts stay around the error page. */
  depth: number;
  load: () => Promise<VaporComponent>;
};

/** What is on screen. The browser's entry changes it on each visit, so a reader
 * inside a component follows it. */
export type PageView = {
  readonly page: VaporComponent;
  readonly layouts: readonly VaporComponent[];
  readonly props: Record<string, unknown>;
  /** Changes when a visit must not keep the state of the page before it. */
  readonly pageKey: number;
  /** Counts the visits, for a boundary to forget its error. */
  readonly generation: number;
  boundaryAt: (depth: number) => Boundary | undefined;
  onFailure: () => void;
};
