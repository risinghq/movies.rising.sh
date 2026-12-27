// Finds a show's people in the text that says who is in a post.
import { slugify } from "../src/shared/slug";
import type { TextPart } from "../src/shared/voices";
import type { NamedPerson } from "./voice-file";

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const personHref = (person: NamedPerson) => `/person/${slugify(person.name, person.personTmdbId)}`;

type NamedPart = { text: string; person: NamedPerson | null };

function splitAtNames(text: string, people: readonly NamedPerson[]): NamedPart[] {
  if (text === "") return [];

  const byName = new Map(
    people.flatMap((person) => [person.name, ...person.aliases].map((name) => [name, person])),
  );
  if (byName.size === 0) return [{ text, person: null }];

  // The longest name goes first, so a full name wins over the first name in it.
  // A first name before another surname is someone else: "guest Sam Neill".
  const names = [...byName.keys()].sort((a, b) => b.length - a.length).map(escapeRegExp);
  const knownName = new RegExp(`(?<!\\p{L})(${names.join("|")})(?!\\p{L}| \\p{Lu})`, "u");
  return text
    .split(knownName)
    .filter((part) => part !== "")
    .map((part) => ({ text: part, person: byName.get(part) ?? null }));
}

/** Splits a text such as "Niko and guest Zach King" so that each known name is a link. */
export function linkPeople(text: string, people: readonly NamedPerson[]): TextPart[] {
  return splitAtNames(text, people).map((part) => ({
    text: part.text,
    href: part.person && personHref(part.person),
  }));
}

/** The people a text names, each once, in the order it names them. */
export function peopleIn(text: string, people: readonly NamedPerson[]): NamedPerson[] {
  return [...new Set(splitAtNames(text, people).flatMap(({ person }) => person ?? []))];
}
