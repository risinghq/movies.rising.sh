/** When the browser starts an island. A page is readable before any of them. */
export type Wake =
  /** At once: the page is for typing in, or continues on its own. */
  | "load"
  /** When a pointer, a finger or the focus reaches it. The first click is kept. */
  | "touch"
  /** When something on the page opens it. See `openIsland`. */
  | "call";
