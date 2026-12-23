import { defineHandler } from "void";

export const GET = defineHandler((c) => c.redirect("/explore", 301));
