export type WatchService = { name: string; logoPath: string | null };

export type WatchOptions = {
  /** TMDB's page for the title in the country. It holds the prices and the links. */
  link: string;
  stream: WatchService[];
  free: WatchService[];
  rentOrBuy: WatchService[];
};

export type WatchOptionsHere = {
  /** The visitor's country, or null when the connection does not tell it. */
  country: string | null;
  options: WatchOptions | null;
};
