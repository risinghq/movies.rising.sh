import { defineMiddleware } from "void";
import { edgeHeaders } from "@/shared/edge-policy";

// First of the middleware, so it sees the response every other one has finished.
export default defineMiddleware(async (c, next) => {
  await next();

  for (const [name, value] of Object.entries(edgeHeaders(c.req.raw, c.res))) {
    c.header(name, value, { append: name === "Vary" });
  }
});
