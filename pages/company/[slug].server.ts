import { defineHandler, defineHead } from "void";
import type { InferProps } from "void";
import { pageHead } from "@/shared/head";
import { getUser } from "void/auth";
import { logger } from "void/log";
import { findCompany } from "@/domain/catalog/metadata";
import { loadStudioTiles } from "@/read-models/studios";
import { listCompanyTitles, type CompanyTitle } from "@/services/company-titles";
import { parseCompanyFilter, parseCompanySlug } from "@/shared/company";
import { findStudio } from "@/shared/studios";

export type Props = InferProps<typeof loader>;

export const loader = defineHandler(async (c) => {
  const ref = parseCompanySlug(c.req.param("slug") as string);
  const company = ref ? await findCompany(ref.kind, ref.tmdbId) : null;
  if (!company) return c.notFound();

  const filter = parseCompanyFilter(c.req.query("type"));
  const known = company.kind === "company" ? findStudio(company.tmdbId) : undefined;
  const [studio] = known && filter === "all" ? await loadStudioTiles([known]) : [];

  const user = getUser();
  let titles: CompanyTitle[] = [];
  let hasMore = false;
  let failed = false;
  try {
    ({ titles, hasMore } = await listCompanyTitles({
      kind: company.kind,
      tmdbId: company.tmdbId,
      filter,
      page: 1,
      userId: user?.id ?? null,
    }));
  } catch (error) {
    logger.warn("company titles failed", { tmdbId: company.tmdbId, error: String(error) });
    failed = true;
    c.header("Cache-Control", "no-store"); // The next visitor should get another try.
  }

  return { company, studio, filter, titles, hasMore, failed };
});

export const head = defineHead<Props>((c, { company, studio }) => {
  const works = company.kind === "network" ? "Shows on" : "Films and shows from";

  return pageHead({
    title: company.name,
    canonicalPath: c.req.path,
    description: studio?.about ?? `${works} ${company.name}, with what you have tracked.`,
  });
});
