import { defineHead } from "void";
import { pageHead } from "@/shared/head";

export const head = defineHead(() => pageHead({ title: "about", canonicalPath: "/about" }));
