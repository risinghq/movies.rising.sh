<script setup lang="ts">
import { computed } from "vue";
import type { ProfileCalendarDay } from "@/domain/insights/profile";
import { dayText } from "@/shared/dates";
import { countText } from "@/shared/voices";

/** A year of days, a column for each week. A narrow place shows the latest half. */
const props = defineProps<{
  days: ProfileCalendarDay[];
}>();

type CalendarWeek = {
  key: string;
  label: string;
  days: Array<ProfileCalendarDay | null>;
};

const NARROW_WEEKS = 26;
const monthFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
});

const maxCount = computed(() => Math.max(...props.days.map((day) => day.count), 0));
const weeks = computed(() => buildWeeks(props.days));

const summary = computed(() => {
  const watched = props.days.filter((day) => day.count > 0).length;
  return `watched something on ${countText(watched, "day")}.`;
});

function buildWeeks(days: ProfileCalendarDay[]): CalendarWeek[] {
  const columns = days.reduce(appendDay, [] as CalendarWeek[]);
  labelWeeks(columns);
  return columns;
}

function labelWeeks(columns: CalendarWeek[]) {
  let previousMonth = "";
  for (const column of columns) {
    const month = weekMonth(column);
    column.label = month !== previousMonth ? month : "";
    if (month) previousMonth = month;
  }

  // The first month often has one week left, and its name would run into the next one.
  if (columns.slice(1, 3).some((column) => column.label)) columns[0]!.label = "";
}

function appendDay(columns: CalendarWeek[], day: ProfileCalendarDay): CalendarWeek[] {
  const weekday = utcWeekday(day.date);
  if (columns.length === 0 || weekday === 0) columns.push(emptyWeek());

  const column = columns.at(-1)!;
  if (!column.key) column.key = day.date;
  column.days[weekday] = day;
  return columns;
}

function emptyWeek(): CalendarWeek {
  return { key: "", label: "", days: Array.from({ length: 7 }, () => null) };
}

function weekMonth(column: CalendarWeek): string {
  const firstDay = column.days.find((day) => day !== null);
  return firstDay ? monthFormatter.format(utcDate(firstDay.date)).toLowerCase() : "";
}

/** How strong a day is, from 0 for nothing watched to 3 for the fullest days. */
function levelOf({ count }: ProfileCalendarDay) {
  return maxCount.value === 0 ? 0 : Math.ceil((count / maxCount.value) * 3);
}

function describeDay(day: ProfileCalendarDay) {
  return `${dayText(day.date)}: ${day.count === 1 ? "1 watch" : `${day.count} watches`}`;
}

function utcDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

function utcWeekday(date: string): number {
  return utcDate(date).getUTCDay();
}
</script>

<template>
  <figure class="calendar">
    <div class="weeks" aria-hidden="true">
      <div
        v-for="(week, index) in weeks"
        :key="week.key"
        class="week"
        :class="{ older: index < weeks.length - NARROW_WEEKS }"
      >
        <span class="month">{{ week.label }}</span>
        <template v-for="(day, weekday) in week.days" :key="weekday">
          <span v-if="day" class="day" :data-level="levelOf(day)" :title="describeDay(day)" />
          <span v-else class="day none" />
        </template>
      </div>
    </div>
    <figcaption class="summary">{{ summary }}</figcaption>
  </figure>
</template>

<style scoped>
.calendar {
  font-family: var(--font-mono, monospace);
  container-type: inline-size;
}

.weeks {
  display: grid;
  grid-auto-columns: minmax(0, 1fr);
  grid-auto-flow: column;
  gap: 0.1875rem;
}

.week {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 0.1875rem;
}

/* A month's name is wider than its week, and hangs over the ones after it. */
.month {
  block-size: 1.25rem;
  color: var(--fg-subtle);
  font-size: 0.75rem;
  white-space: nowrap;
}

.day {
  aspect-ratio: 1;
  border-radius: 20%;
  background: var(--bg-elevated);
}

.day[data-level="1"] {
  background: color-mix(in oklab, var(--accent) 40%, var(--bg-elevated));
}

.day[data-level="2"] {
  background: color-mix(in oklab, var(--accent) 70%, var(--bg-elevated));
}

.day[data-level="3"] {
  background: var(--accent);
}

.day.none {
  background: none;
}

.summary {
  margin-block-start: 0.75rem;
  color: var(--fg-muted);
  font-size: 0.8125rem;
}

@container (width < 40rem) {
  .older {
    display: none;
  }
}
</style>
