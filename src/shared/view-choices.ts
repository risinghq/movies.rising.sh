import { LIBRARY_STATUSES } from "./library-status";

const LAYOUTS = ["grid", "list"] as const;

export type MediaLayout = (typeof LAYOUTS)[number];

/**
 * How this browser likes a page to look. Each choice is a cookie, so the server
 * already draws the page that way. A request with a cookie skips the edge cache,
 * so a choice goes only to the pages under its path. The first value is the default.
 */
const CHOICES = {
  "library-layout": { path: "/", values: LAYOUTS },
  "library-status": { path: "/", values: ["all", ...LIBRARY_STATUSES] },
  "library-type": { path: "/", values: ["all", "movie", "show"] },
  "library-sort": { path: "/", values: ["updated", "title", "rating", "status"] },
  "search-layout": { path: "/search", values: LAYOUTS },
  "theme-choice": { path: "/settings", values: ["dark", "light", "system"] },
} as const satisfies Record<string, { path: string; values: readonly [string, ...string[]] }>;

export type ChoiceName = keyof typeof CHOICES;
export type ChoiceValue<Name extends ChoiceName> = (typeof CHOICES)[Name]["values"][number];

const ONE_YEAR = 60 * 60 * 24 * 365;

/** The saved value in a Cookie header, or the default when there is none this app knows. */
export function readChoice<Name extends ChoiceName>(
  cookies: string | undefined,
  name: Name,
): ChoiceValue<Name> {
  const values: readonly ChoiceValue<Name>[] = CHOICES[name].values;
  const saved = cookies
    ?.split("; ")
    .find((cookie) => cookie.startsWith(`${name}=`))
    ?.slice(name.length + 1);

  return values.find((value) => value === saved) ?? values[0]!;
}

export function choiceCookie<Name extends ChoiceName>(name: Name, value: ChoiceValue<Name>) {
  return `${name}=${value}; Path=${CHOICES[name].path}; Max-Age=${ONE_YEAR}; SameSite=Lax; Secure`;
}
