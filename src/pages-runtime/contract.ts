// What the server writes about the islands of a page, and the browser reads.

/** The id of the script that holds the props of every island. */
export const ISLAND_PROPS_ID = "island-props";

/** Keeps the ids Vue makes in one island apart from those of the others. The name is in it
 * because a panel of another document can join the page. See `tabs.ts`. */
export const islandIdPrefix = (name: string, index: number) => `${name}-${index}`;

/** When the browser starts an island. A page is readable before any of them. */
export type Wake =
  /** At once: the page is for typing in, or continues on its own. */
  | "load"
  /** When a pointer, a finger or the focus reaches it. The first click is kept. */
  | "touch"
  /** In idle time after the load, or sooner when something opens it. See `openIsland`. */
  | "call";
