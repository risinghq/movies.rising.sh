/** The field of the header. The search page reads what is typed in it. */
export const searchField = () => document.querySelector<HTMLInputElement>("#header-search");

export function clearSearch() {
  const field = searchField();
  if (!field) return;

  field.value = "";
  field.dispatchEvent(new Event("input", { bubbles: true }));
  field.focus();
}
