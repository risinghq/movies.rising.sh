<script setup lang="ts">
import { computed, onMounted, useTemplateRef } from "vue";
import type { ProfileCalendarDay } from "@/domain/insights/profile";
import { dayText } from "@/shared/dates";
import { countText } from "@/shared/voices";

const props = defineProps<{
  days: ProfileCalendarDay[];
}>();

const weekdayLabels = ["sun", "mon", "tue", "wed", "thu", "fri", "sat"];
const monthFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  timeZone: "UTC",
});

type CalendarWeek = {
  key: string;
  label: string;
  days: Array<ProfileCalendarDay | null>;
};

const intensitySteps = [
  { floor: 0.67, className: "border-fg/60 bg-fg/60" },
  { floor: 0.34, className: "border-fg/35 bg-fg/35" },
  { floor: 0, className: "border-fg/15 bg-fg/15" },
];

const maxCount = computed(() => Math.max(...props.days.map((day) => day.count), 0));
const weeks = computed(() => buildWeeks(props.days));

const summary = computed(() => {
  const watched = props.days.filter((day) => day.count > 0).length;
  return `watched something on ${countText(watched, "day")} in the last year`;
});

// Today is the last column, and a phone shows only a third of the year.
const scroller = useTemplateRef("scroller");
onMounted(() => {
  if (scroller.value) scroller.value.scrollLeft = scroller.value.scrollWidth;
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

function intensityClass(count: number) {
  if (count === 0 || maxCount.value === 0) {
    return "border-border bg-bg-elevated";
  }

  const ratio = count / maxCount.value;
  return intensitySteps.find((step) => ratio >= step.floor)!.className;
}

function describeDay(day: ProfileCalendarDay) {
  const watches = day.count === 1 ? "1 watch" : `${day.count} watches`;
  return `${dayText(day.date)}: ${watches}`;
}

function utcDate(date: string): Date {
  return new Date(`${date}T00:00:00Z`);
}

function utcWeekday(date: string): number {
  return utcDate(date).getUTCDay();
}
</script>

<template>
  <div
    ref="scroller"
    class="overflow-x-auto rounded-lg border border-border bg-bg-subtle p-4 focus-ring"
    role="region"
    aria-label="activity calendar"
    tabindex="0"
  >
    <div
      class="flex w-max gap-3 font-mono text-[0.65rem] text-fg-subtle"
      role="img"
      :aria-label="summary"
    >
      <div class="week">
        <span />
        <span v-for="label in weekdayLabels" :key="label" class="flex items-center">
          {{ label }}
        </span>
      </div>

      <div class="flex gap-1">
        <div v-for="week in weeks" :key="week.key" class="week w-3.5">
          <span class="whitespace-nowrap">{{ week.label }}</span>
          <template v-for="(day, weekday) in week.days" :key="weekday">
            <span
              v-if="day"
              :title="describeDay(day)"
              class="size-3.5 rounded-[4px] border"
              :class="intensityClass(day.count)"
            />
            <span v-else class="size-3.5" />
          </template>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* A month's name is wider than its week, and hangs over the ones after it. */
.week {
  display: grid;
  grid-template-rows: 1rem repeat(7, 0.875rem);
  gap: 0.25rem;
}
</style>
