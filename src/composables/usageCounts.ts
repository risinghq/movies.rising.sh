import { placeOf, type Usage, type UsageEvent } from "@/shared/usage";

// Lives as long as the page. Nothing is stored to follow a visitor to the next one.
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

/** Counts a film that joins a library, when a quote was heard on the same page. */
export function countFilmAdded() {
  if (heardQuote) send("film_added");
}
