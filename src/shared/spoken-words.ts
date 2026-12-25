// How a clip's words become short phrases that follow the voice.

/** A few words of one line, short enough to read while they are said. */
export type Phrase = {
  /** The line's place in the clip. */
  line: number;
  words: string[];
  starts: number[];
};

type TimedLine = { text: string; starts: readonly number[] };

// Two lines on a narrow card.
const LONGEST_PHRASE_TEXT = 56;
const CLAUSE_PHRASE = 8;
const SHORT_PHRASE = 4;
// Spanish words that open a clause, so a phrase can end before one.
const JOINING_WORDS = new Set(["y", "pero", "que", "porque", "como", "cuando", "donde"]);
// Words that belong to the one after them, so a full phrase does not end on one.
const LEANING_WORDS = new Set(
  (
    "y pero que porque como cuando donde o a al de del en con por para sin " +
    "el la los las lo un una unos unas su sus se no muy más es ha"
  ).split(" "),
);

// A change of colour takes a moment to be seen, so a word lights just before
// it is heard.
const LEAD_SECONDS = 0.06;

const LOUDNESS_PER_SECOND = 10;
const LOUDEST = 9;

export function wordsOf(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

function fitsPhrase(words: readonly string[]): boolean {
  return words.join(" ").length <= LONGEST_PHRASE_TEXT;
}

/** How many of the words, from the first, one phrase can take. */
function mostWords(words: readonly string[]): number {
  if (fitsPhrase(words)) return words.length;
  const fitting = words.findIndex((_, index) => !fitsPhrase(words.slice(0, index + 1)));
  const lastStrong = words.slice(0, fitting).findLastIndex((word) => !LEANING_WORDS.has(word));
  return Math.max(1, lastStrong + 1);
}

/** The start of a text, as long as a phrase may be. */
export function openingOf(text: string): string {
  const words = wordsOf(text);
  if (fitsPhrase(words)) return text;
  const opening = words.slice(0, mostWords(words)).join(" ");
  return `${opening.replace(/[.,;:…]+$/, "")}…`;
}

/** Whether the phrase that opens at `first` ends with the word at `index`. */
function endsPhrase(words: readonly string[], first: number, index: number): boolean {
  const length = index - first + 1;
  const wordsLeft = words.length - index - 1;
  if (wordsLeft === 0) return true;
  if (length >= mostWords(words.slice(first))) return true;
  // Ends early when the rest would not fit, so no word is left on its own.
  if (wordsLeft === SHORT_PHRASE && !fitsPhrase(words.slice(first))) return true;
  if (length < SHORT_PHRASE || wordsLeft < SHORT_PHRASE) return false;
  if (/[.!?…:»,]$/.test(words[index])) return true;
  return length >= CLAUSE_PHRASE && JOINING_WORDS.has(words[index + 1]);
}

function linePhrases({ text, starts }: TimedLine, line: number): Phrase[] {
  const words = wordsOf(text);
  const phrases: Phrase[] = [];
  let first = 0;
  for (let index = 0; index < words.length; index += 1) {
    if (!endsPhrase(words, first, index)) continue;
    const next = index + 1;
    phrases.push({ line, words: words.slice(first, next), starts: starts.slice(first, next) });
    first = next;
  }
  return phrases;
}

export function phrasesOf(lines: readonly TimedLine[]): Phrase[] {
  return lines.flatMap(linePhrases);
}

/** The index of the last start that has come, or -1 before the first. */
export function lastStarted(starts: readonly number[], seconds: number): number {
  return starts.findLastIndex((start) => start <= seconds + LEAD_SECONDS);
}

export function clipSeconds(loudness: string): number {
  return loudness.length / LOUDNESS_PER_SECOND;
}

/** How loud a clip is at a moment, from 0 to 1. */
export function loudnessAt(loudness: string, seconds: number): number {
  const digit = loudness[Math.floor(seconds * LOUDNESS_PER_SECOND)] ?? "0";
  return Number(digit) / LOUDEST;
}

/** Whether a quote can be played. A written one has no clip. */
export function isHeard<Quote extends { clip: unknown }>(
  quote: Quote,
): quote is Quote & { clip: NonNullable<Quote["clip"]> } {
  return quote.clip !== null;
}

/** The quoted part of what is said. */
export function mainText(lines: readonly { main: boolean; text: string }[]): string {
  return lines
    .filter((line) => line.main)
    .map((line) => line.text)
    .join(" ");
}
