import { onMounted, ref } from "vue";
import { modKeyText } from "@/shared/mod-key";

/** The key that goes with K to open the palette, as this keyboard names it. */
export function useModKey() {
  // The server cannot know the platform, so it renders ⌘ and the client corrects it.
  const modKey = ref("⌘");

  onMounted(() => {
    modKey.value = modKeyText();
  });

  return modKey;
}
