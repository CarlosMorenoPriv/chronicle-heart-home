/**
 * Accent- and case-insensitive search. Every word of the query must appear
 * somewhere in the text, so "maria lopez" matches "María Fernanda López".
 */
export function matchesQuery(text: string, query: string): boolean {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "");
  const hay = norm(text);
  return norm(query)
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w));
}
