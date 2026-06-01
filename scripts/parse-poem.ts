/**
 * Extract the verse from a Textorcist wiki page's wikitext.
 *
 * Rule (per SPEC → Data Source): take the content of the <poem>...</poem>
 * block under the "== Text ==" heading; strip wiki markup ([[..]], ''..'',
 * __TOC__); trim trailing whitespace per line; join lines with "\n".
 */
export function parsePoem(wikitext: string): string {
  // Isolate everything from the "== Text ==" heading onward so we grab the
  // verse's <poem> block, not some other section's.
  const headingMatch = wikitext.match(/==\s*Text\s*==/i);
  const fromHeading = headingMatch
    ? wikitext.slice(headingMatch.index! + headingMatch[0].length)
    : wikitext;

  const poemMatch = fromHeading.match(/<poem>([\s\S]*?)<\/poem>/i);
  if (!poemMatch) {
    throw new Error("no <poem> block found under == Text ==");
  }

  const inner = poemMatch[1];

  const cleaned = inner
    // [[target|display]] -> display ; [[target]] -> target
    .replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g, "$1")
    // ''italic'' / '''bold''' -> plain
    .replace(/'{2,}/g, "")
    // __TOC__ and similar magic words
    .replace(/__[A-Z]+__/g, "");

  const lines = cleaned.split("\n").map((line) => line.replace(/\s+$/, ""));

  // Drop leading/trailing blank lines introduced by the <poem> tags.
  while (lines.length > 0 && lines[0].trim() === "") lines.shift();
  while (lines.length > 0 && lines[lines.length - 1].trim() === "") lines.pop();

  return lines.join("\n");
}
