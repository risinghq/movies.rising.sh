import { defineMiddleware, type CloudContext as Context } from "void";
import { LAST_WRITE_COOKIE } from "@/shared/last-write";

const READS = new Set(["GET", "HEAD", "OPTIONS"]);

/** A usage count changes no page. */
const isWrite = ({ req }: Context) =>
  !READS.has(req.method) && req.path.startsWith("/api/") && req.path !== "/api/usage";

export default defineMiddleware(async (c, next) => {
  await next();
  if (!isWrite(c) || c.res.status >= 400) return;

  c.header("Set-Cookie", `${LAST_WRITE_COOKIE}=${Date.now()}; Path=/; SameSite=Lax; Secure`, {
    append: true,
  });
});
