import { defineHandler } from "void";
import { requireAuth } from "void/auth";
import { exportLibrary } from "@/read-models/library-export";

export const GET = defineHandler(async (c) => {
  const library = await exportLibrary(requireAuth(c).id);
  const day = library.exportedAt.slice(0, 10);

  return new Response(JSON.stringify(library, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="movies.rising.sh-${day}.json"`,
      "Cache-Control": "private, no-store",
    },
  });
});
