import { onMounted, ref, type Ref } from "vue";
import { searchField } from "@/shell/search-field";

/** What the header's field holds. The page answers it, so Enter goes nowhere. */
export function useSearchField(initial: string): Ref<string> {
  const query = ref(initial);

  onMounted(() => {
    const field = searchField();
    if (!field) return;

    // It may hold what was typed before this ran, or what Back restored.
    query.value = field.value;
    field.addEventListener("input", () => {
      query.value = field.value;
    });
    field.form?.addEventListener("submit", (event) => {
      event.preventDefault();
      field.blur(); // Puts the keyboard of a phone away.
    });
    if (!field.value) field.focus();
  });

  return query;
}
