/**
 * Extract the verse from a Textorcist wiki page's wikitext.
 *
 * Rule (per SPEC → Data Source): take the content of the <poem>...</poem>
 * block under the "== Text ==" heading; strip wiki markup ([[..]], ''..'',
 * __TOC__); trim trailing whitespace per line; join lines with "\n".
 */
export function parsePoem(_wikitext: string): string {
  throw new Error("not implemented");
}
