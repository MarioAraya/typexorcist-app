/**
 * Fetch the 10 Textorcist boss verses from the Fandom MediaWiki API and write
 * them to src/data/texts.json (committed). Run once at dev/build prep:
 *
 *   npm run fetch-texts
 *
 * Direct page scraping is blocked (HTTP 403); the action=parse API works.
 */
import { writeFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parsePoem } from "./parse-poem.ts";
import type { TextEntry } from "../src/lib/types.ts";

const API = "https://textorcist.fandom.com/api.php";

/** Boss text subpages in chronological game order. */
const PAGES: { boss: string; page: string }[] = [
  { boss: "Caesar the Thief", page: "Caesar the Thief/Text" },
  { boss: "Magda the Possessed", page: "Magda the Possessed/Text" },
  { boss: "Matthew the Gangster", page: "Matthew the Gangster/Text" },
  { boss: "Enoch Varg The Devil's Son", page: "Enoch Varg The Devil's Son/Text" },
  { boss: "Mother Superior", page: "Mother Superior/Text" },
  { boss: "Ray's Master", page: "Ray's Master/Text" },
  { boss: "Head Guard Furius", page: "Head Guard Furius/Text" },
  { boss: "Cardinal", page: "Cardinal/Text" },
  { boss: "Laurentius IV", page: "Laurentius IV/Text" },
  { boss: "Lilith", page: "Lilith/Text" },
];

/** slugify a boss name into a stable id. */
function toId(boss: string): string {
  return boss
    .toLowerCase()
    .replace(/['']/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

async function fetchWikitext(page: string): Promise<string> {
  const url = `${API}?action=parse&page=${encodeURIComponent(
    page,
  )}&format=json&prop=wikitext`;
  const res = await fetch(url, {
    headers: { "User-Agent": "textorcist-typing/0.1 (typing practice app)" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${page}`);
  }
  const json = (await res.json()) as {
    parse?: { wikitext?: { "*": string } };
    error?: { info: string };
  };
  if (json.error) throw new Error(`API error for ${page}: ${json.error.info}`);
  const wikitext = json.parse?.wikitext?.["*"];
  if (!wikitext) throw new Error(`no wikitext returned for ${page}`);
  return wikitext;
}

async function main(): Promise<void> {
  const entries: TextEntry[] = [];

  for (let i = 0; i < PAGES.length; i++) {
    const { boss, page } = PAGES[i];
    process.stdout.write(`Fetching ${page} ... `);
    const wikitext = await fetchWikitext(page);
    const text = parsePoem(wikitext);
    if (!text) throw new Error(`empty verse parsed for ${page}`);
    entries.push({
      id: toId(boss),
      boss,
      order: i + 1,
      characterCount: text.length,
      text,
    });
    console.log(`ok (${text.length} chars)`);
  }

  const __dirname = dirname(fileURLToPath(import.meta.url));
  const outPath = resolve(__dirname, "../src/data/texts.json");
  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, JSON.stringify(entries, null, 2) + "\n", "utf8");
  console.log(`\nWrote ${entries.length} texts -> ${outPath}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
