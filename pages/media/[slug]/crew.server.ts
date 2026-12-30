import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { getUser } from "void/auth";
import { craftsAmong } from "@/shared/crafts";
import { mediaHead } from "@/shared/head";
import { loadMedia } from "@/services/media-hydration";
import { capDepartments, groupByDepartment, listAllCrew, rankCrew } from "@/domain/catalog/credits";
import { loadTitleTracking } from "@/domain/tracking/title-view";

export type Props = InferProps<typeof loader>;

// A long show credits hundreds of people per department; the page lists the
// top of each and opens one department in full through `?department=`.
const DEPARTMENT_PREVIEW = 12;

const craftLinks = (members: readonly { job: string }[]) =>
  craftsAmong(members.map((member) => member.job)).map(({ slug, name }) => ({ slug, name }));

export const loader = defineHandler(async (c) => {
  const user = getUser();
  const item = await loadMedia(c.req.param("slug") as string, { canIngest: user !== null });
  if (!item) return c.notFound();

  const [crew, tracking] = await Promise.all([listAllCrew(item.id), loadTitleTracking(user, item)]);

  const expanded = c.req.query("department") ?? null;
  const groups = groupByDepartment(crew).map(({ department, members }) => ({
    department,
    members: rankCrew(members),
  }));
  const crewGroups = capDepartments(groups, DEPARTMENT_PREVIEW, expanded).map((group, index) => ({
    ...group,
    crafts: craftLinks(groups[index].members),
  }));
  return { media: item, crewGroups, expanded, tracking };
});

export const head = defineHead<Props>((c, props) => mediaHead(props.media, c.req.path, "crew"));
