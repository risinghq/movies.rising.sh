export type VoiceKind = "show" | "person";

/** The filter a member can put on a voice's posts. */
export type PostFilter = "all" | "ready";

export function countText(count: number, noun: string) {
  return `${count.toLocaleString("en")} ${noun}${count === 1 ? "" : "s"}`;
}

/** A link into the post, at the second the film comes up when it is known. */
export function postUrlAt(url: string, startsAtSeconds: number | null) {
  if (startsAtSeconds === null) return url;
  const target = new URL(url);
  target.searchParams.set("t", `${startsAtSeconds}s`);
  return target.href;
}

export function timestampText(seconds: number) {
  const pad = (value: number) => String(value).padStart(2, "0");
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const rest = pad(seconds % 60);
  return hours > 0 ? `${hours}:${pad(minutes)}:${rest}` : `${minutes}:${rest}`;
}
