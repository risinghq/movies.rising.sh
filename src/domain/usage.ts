import { gte, sql, sum } from "drizzle-orm";
import { db } from "void/db";
import { usageCounts } from "@schema";
import { USAGE_PLACES, type Usage, type UsageEvent, type UsagePlace } from "@/shared/usage";

const DAY_MS = 24 * 60 * 60 * 1000;

const dayOf = (now: number) => new Date(now).toISOString().slice(0, 10);

export async function countUsage({ event, place }: Usage, now: number): Promise<void> {
  await db
    .insert(usageCounts)
    .values({ day: dayOf(now), event, place, count: 1 })
    .onConflictDoUpdate({
      target: [usageCounts.day, usageCounts.event, usageCounts.place],
      set: { count: sql`${usageCounts.count} + 1` },
    });
}

export type PlaceUsage = { place: UsagePlace } & Record<UsageEvent, number>;

/** The totals of each kind of page over the last days, today included. */
export async function listUsage(days: number, now: number): Promise<PlaceUsage[]> {
  const rows = await db
    .select({
      event: usageCounts.event,
      place: usageCounts.place,
      total: sum(usageCounts.count).mapWith(Number),
    })
    .from(usageCounts)
    .where(gte(usageCounts.day, dayOf(now - (days - 1) * DAY_MS)))
    .groupBy(usageCounts.event, usageCounts.place);

  const totalOf = (event: UsageEvent, place: UsagePlace) =>
    rows.find((row) => row.event === event && row.place === place)?.total ?? 0;
  return USAGE_PLACES.map((place) => ({
    place,
    quote_played: totalOf("quote_played", place),
    quote_finished: totalOf("quote_finished", place),
    film_added: totalOf("film_added", place),
  }));
}
