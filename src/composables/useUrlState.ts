import { watch, type Ref } from "vue";

/** Keeps filters in the address. The server reads them when the page opens. */
export function useUrlState(
  state: Record<string, Ref<string>>,
  defaults: Record<string, string> = {},
) {
  function writeToUrl() {
    const params = new URLSearchParams(window.location.search);
    for (const [key, ref] of Object.entries(state)) {
      const value = ref.value;
      if (value && value !== defaults[key]) params.set(key, value);
      else params.delete(key);
    }
    const qs = params.toString();
    window.history.replaceState(window.history.state, "", qs ? `?${qs}` : window.location.pathname);
  }

  watch(Object.values(state), writeToUrl);
}
