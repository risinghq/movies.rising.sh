import { defineHandler } from "void";
import * as v from "valibot";
import { nameLine } from "@/domain/voices/line-names";
import { adminUser } from "@/shared/admin";

const Body = v.object({
  voiceSlug: v.string(),
  postSlug: v.string(),
  clip: v.string(),
  line: v.pipe(v.number(), v.integer(), v.minValue(0)),
  text: v.string(),
  speaker: v.nullable(v.string()),
});

export const POST = defineHandler(async (c) => {
  if (!(await adminUser(c))) return c.notFound();

  const body = v.safeParse(Body, await c.req.json().catch(() => null));
  if (!body.success) return c.json({ error: "send a line and a speaker" }, 400);

  const isNamed = await nameLine(body.output, Date.now());
  return isNamed
    ? c.json({ ok: true })
    : c.json({ error: "this line has changed. reload the page" }, 409);
});
