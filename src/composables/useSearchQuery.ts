import { inject, provide, ref, type InjectionKey, type Ref } from "vue";

// The header field and the search page share one query. It lives in the
// layout's setup, not at module scope, so server renders never share it.
const key: InjectionKey<Ref<string>> = Symbol("search-query");

export function provideSearchQuery(initial: string): Ref<string> {
  const query = ref(initial);
  provide(key, query);
  return query;
}

export function useSearchQuery(): Ref<string> {
  const query = inject(key);
  if (!query) throw new Error("useSearchQuery needs provideSearchQuery in the layout");
  return query;
}
