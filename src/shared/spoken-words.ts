// How a clip's words become short phrases that follow the voice.

/** A few words of one line, short enough to read while they are said. */
export type Phrase = {
  /** The line's place in the clip. */
  line: number;
  words: string[];
  /** Where the second row starts, or null for a remark of one row. */
  turnsAt: number | null;
  starts: number[];
};

type TimedLine = { text: string; starts: readonly number[] };
type SpokenBy = TimedLine & { speaker: { name: string } | null };

// In letters. A remark that fits one row takes one. Anything longer is set in two rows,
// phrase after phrase, so the words keep one shape for as long as someone talks.
const LONGEST_ROW = 28;
const COMFORTABLE_PHRASE = 38;
const SCRAP = 22;
// Words that open a clause, so a phrase can end before one. The shows speak Spanish or English.
const JOINING_WORDS = new Set(
  "y pero que porque como cuando donde and but that because when where which who if so".split(" "),
);
// Words that belong to the one after them, so a full phrase does not end on one.
const LEANING_WORDS = new Set(
  (
    "y pero que porque como cuando donde o a al de del en con por para sin " +
    "el la los las lo un una unos unas su sus se no muy más es ha " +
    "and but that because when where which who if so or to of in on at for with from by as " +
    "the an my your his her its our their this i you he she it we they " +
    "i'm it's is are was were be not very just like"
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

const lengthOf = (words: readonly string[]) => words.join(" ").length;

const isRemark = (words: readonly string[]) => lengthOf(words) <= LONGEST_ROW;

/** The best place to turn into a second row, or null where two rows cannot hold it. */
function turnOf(words: readonly string[]): number | null {
  let best: { turn: number; cost: number } | null = null;
  for (let turn = 1; turn < words.length; turn += 1) {
    const [top, foot] = [lengthOf(words.slice(0, turn)), lengthOf(words.slice(turn))];
    if (Math.max(top, foot) > LONGEST_ROW) continue;
    const cost = Math.abs(top - foot) + stopCost(words[turn - 1], words[turn]) / 4;
    if (!best || cost < best.cost) best = { turn, cost };
  }
  return best?.turn ?? null;
}

function fitsPhrase(words: readonly string[]): boolean {
  return isRemark(words) || turnOf(words) !== null;
}

/** A text no longer than a phrase, as the one or two rows it is set in. */
export function rowsOf(text: string): string[] {
  const words = wordsOf(text);
  const turn = isRemark(words) ? null : turnOf(words);
  if (turn === null) return [text];
  return [words.slice(0, turn).join(" "), words.slice(turn).join(" ")];
}

/** The start of a text, as long as a phrase may be. */
export function openingOf(text: string): string {
  const words = wordsOf(text);
  if (fitsPhrase(words)) return text;

  const cutAfter = (index: number) => [...words.slice(0, index), `${words[index]}…`];
  const tooLong = words.findIndex((_, index) => !fitsPhrase(cutAfter(index)));
  const lastStrong = words.slice(0, tooLong).findLastIndex((word) => !LEANING_WORDS.has(word));
  const opening = words.slice(0, Math.max(1, lastStrong + 1)).join(" ");
  return `${opening.replace(/[.,;:…]+$/, "")}…`;
}

/** How badly a phrase or a row reads when it stops between these two words. */
function stopCost(last: string, next: string | undefined): number {
  if (next === undefined || /[.!?…]$/.test(last)) return 0;
  if (/[:;»,]$/.test(last)) return 10;
  if (LEANING_WORDS.has(last.toLowerCase())) return 100;
  return JOINING_WORDS.has(next) ? 15 : 40;
}

/** A phrase costs something in itself, so a line has few, and more when it is short. */
function phraseCost(words: readonly string[], next: string | undefined): number {
  const length = lengthOf(words);
  const shortness = Math.max(0, COMFORTABLE_PHRASE - length) + (length < SCRAP ? 200 : 0);
  return 25 + shortness + stopCost(words[words.length - 1], next);
}

/** Where each phrase of a long line ends, chosen for the line as a whole. */
function phraseEnds(words: readonly string[]): number[] {
  const best: { cost: number; ends: number[] }[] = [{ cost: 0, ends: [] }];
  for (let end = 1; end <= words.length; end += 1) {
    for (let first = end - 1; first >= 0; first -= 1) {
      const phrase = words.slice(first, end);
      if (phrase.length > 1 && !fitsPhrase(phrase)) break;
      const cost = best[first].cost + phraseCost(phrase, words[end]);
      if (!best[end] || cost < best[end].cost) {
        best[end] = { cost, ends: [...best[first].ends, end] };
      }
    }
  }
  return best[words.length].ends;
}

function linePhrases({ text, starts }: TimedLine, line: number): Phrase[] {
  const words = wordsOf(text);
  if (isRemark(words)) return [{ line, words, turnsAt: null, starts: [...starts] }];

  const ends = phraseEnds(words);
  return ends.map((end, index) => {
    const first = index === 0 ? 0 : ends[index - 1];
    const phrase = words.slice(first, end);
    return { line, words: phrase, turnsAt: turnOf(phrase), starts: starts.slice(first, end) };
  });
}

export function phrasesOf(lines: readonly TimedLine[]): Phrase[] {
  return lines.flatMap(linePhrases);
}

/** What one person says until someone else talks. `line` is the first of its lines. */
export type Turn<Line> = { line: Line; words: string[]; starts: number[] };

export function turnsOf<Line extends TimedLine>(
  lines: readonly Line[],
  speakerOf: (line: Line) => string | undefined,
): Turn<Line>[] {
  const turns: Turn<Line>[] = [];
  for (const line of lines) {
    const last = turns.at(-1);
    if (last && speakerOf(last.line) === speakerOf(line)) {
      last.words.push(...wordsOf(line.text));
      last.starts.push(...line.starts);
    } else {
      turns.push({ line, words: wordsOf(line.text), starts: [...line.starts] });
    }
  }
  return turns;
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

/** What the first person says before someone else talks, which is where a clip starts. */
export function firstWords(lines: readonly SpokenBy[]): string {
  return turnsOf(lines, (line) => line.speaker?.name)[0].words.join(" ");
}

/**
 * The quoted part of what is said, up to where someone cuts in: words said a minute apart
 * must not read as one sentence. It stands alone, so it opens with a capital.
 */
export function mainText(lines: readonly { main: boolean; text: string }[]): string {
  const start = lines.findIndex((line) => line.main);
  const end = lines.findIndex((line, index) => index > start && !line.main);
  const quoted = lines
    .slice(start, end === -1 ? undefined : end)
    .map((line) => line.text)
    .join(" ");
  return quoted.charAt(0).toUpperCase() + quoted.slice(1);
}
