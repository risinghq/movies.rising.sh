import { onMounted, watch } from "vue";
import { useViewChoice } from "@/composables/useViewChoice";
import {
  LIGHT_SCHEME_QUERY,
  THEME_PREFERENCES,
  THEME_STORAGE_KEY,
  type ThemePreference,
} from "@/shared/theme";

/** The head script applies the theme from localStorage on every page, also on one
 * the edge keeps. The cookie only tells the server which one the settings show. */
export function useColorTheme(saved: ThemePreference) {
  const preference = useViewChoice("theme-choice", saved);

  onMounted(() => {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    preference.value = THEME_PREFERENCES.find((p) => p === stored) ?? "dark";
  });

  watch(preference, (p) => {
    localStorage.setItem(THEME_STORAGE_KEY, p);
    const light = p === "system" ? matchMedia(LIGHT_SCHEME_QUERY).matches : p === "light";
    document.documentElement.dataset.scheme = light ? "light" : "dark";
  });

  return preference;
}
