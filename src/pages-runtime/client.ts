import "@/styles/site";
import { startShell } from "@/shell/shell";
import { startIslands } from "./islands";

// The only script a page starts with. It holds no Vue.
startIslands();
startShell();
