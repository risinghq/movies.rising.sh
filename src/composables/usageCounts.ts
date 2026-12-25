import { placeOf, type Usage, type UsageEvent } from "@/shared/usage";

// Lives as long as the visit: a page change inside the site keeps it.
let heardQuote = false;

/** Sends one count. It outlives a page that closes, and a failure is nobody's concern. */
function send(event: UsageEvent) {
  const usage: Usage = { event, place: placeOf(location.pathname) };
  navigator.sendBeacon(
    "/api/usage",
    new Blob([JSON.stringify(usage)], { type: "application/json" }),
  );
}

export function countQuotePlayed() {
  heardQuote = true;
  send("quote_played");
}

export function countQuoteFinished() {
  send("quote_finished");
}

/** Counts a film that joins a library, when the visitor has heard a quote before. */
export function countFilmAdded() {
  if (heardQuote) send("film_added");
}
