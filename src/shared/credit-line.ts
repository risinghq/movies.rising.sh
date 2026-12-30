const NAMED = 2;

const names = new Intl.ListFormat("en");

/** Names for one line. Past two, the rest are counted: "Dayna Grant, Mark Rayner and 4 others". */
export function creditLine(people: readonly string[]): string {
  // Two names and "1 other" is as long as the third name.
  if (people.length <= NAMED + 1) return names.format(people);
  return names.format([...people.slice(0, NAMED), `${people.length - NAMED} others`]);
}
