// How a clip's words become short phrases that follow the voice.

/** A few words of one line, short enough to read while they are said. */
export type Phrase = {
  /** The line's place in the clip. */
  line: number;
  words: string[];
  starts: number[];
};

type TimedLine = { text: string; starts: readonly number[] };

const LONG_PHRASE = 15;
const CLAUSE_PHRASE = 8;
const SHORT_PHRASE = 4;
// Spanish words that open a clause, so a phrase can end before one.
const JOINING_WORDS = new Set(["y", "pero", "que", "porque", "como", "cuando", "donde"]);

// A change of colour takes a moment to be seen, so a word lights just before
// it is heard.
const LEAD_SECONDS = 0.06;

const LOUDNESS_PER_SECOND = 10;
const LOUDEST = 9;

export function wordsOf(text: string): string[] {
  return text.split(/\s+/).filter(Boolean);
}

/** Whether a phrase of `length` words ends with the word at `index`. */
function endsPhrase(words: readonly string[], index: number, length: number): boolean {
  const wordsLeft = words.length - index - 1;
  if (wordsLeft === 0) return true;
  if (length < SHORT_PHRASE || wordsLeft < SHORT_PHRASE) return false;
  if (/[.!?…:»,]$/.test(words[index])) return true;
  if (length >= LONG_PHRASE) return true;
  return length >= CLAUSE_PHRASE && JOINING_WORDS.has(words[index + 1]);
}

function linePhrases({ text, starts }: TimedLine, line: number): Phrase[] {
  const words = wordsOf(text);
  const phrases: Phrase[] = [];
  let first = 0;
  for (let index = 0; index < words.length; index += 1) {
    if (!endsPhrase(words, index, index - first + 1)) continue;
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
