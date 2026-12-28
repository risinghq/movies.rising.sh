import { ref, watch, type Ref } from "vue";
import { choiceCookie, type ChoiceName, type ChoiceValue } from "@/shared/view-choices";

/** A choice the server read from its cookie. A change is kept for the next page load. */
export function useViewChoice<Name extends ChoiceName>(name: Name, saved: ChoiceValue<Name>) {
  const choice = ref(saved) as Ref<ChoiceValue<Name>>;

  watch(choice, (next) => {
    document.cookie = choiceCookie(name, next);
  });

  return choice;
}
