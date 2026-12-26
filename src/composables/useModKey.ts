import { onMounted, ref } from "vue";

/** The key that goes with K to open the palette, as this keyboard names it. */
export function useModKey() {
  // The server cannot know the platform, so it renders ⌘ and the client corrects it.
  const modKey = ref("⌘");

  onMounted(() => {
    if (!/mac|iphone|ipad/i.test(navigator.platform)) modKey.value = "ctrl ";
  });

  return modKey;
}
