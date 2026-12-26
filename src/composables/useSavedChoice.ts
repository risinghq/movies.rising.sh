import { ref, type Ref } from "vue";
import { useSaveAction } from "./useSaveAction";

/** A choice that saves as soon as it is picked, and goes back when the save fails. */
export function useSavedChoice<T extends string>(
  initial: T,
  persist: (choice: T) => Promise<unknown>,
) {
  const choice = ref(initial) as Ref<T>;
  const { saving, error, run } = useSaveAction();

  async function choose(next: T) {
    if (saving.value || next === choice.value) return;

    const previous = choice.value;
    choice.value = next;
    const isSaved = await run(() => persist(next));
    if (!isSaved) choice.value = previous;
  }

  return { choice, choose, error };
}
