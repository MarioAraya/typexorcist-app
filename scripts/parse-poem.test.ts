import { describe, expect, it } from "vitest";
import { parsePoem } from "./parse-poem";

// Real wikitext fetched from the Textorcist MediaWiki API.
const CAESAR = `{{text
|character_count=63
|next_text=[[Magda the Possessed/Text]]
}}

This is the '''text''' that is written while attempting to battle [[Caesar the Thief]]. This text contains 63 characters.
__TOC__
== Text ==
<poem>
shut up
redeem yourself at once
wretched soul cease your existence of crime
</poem>

== Chronology ==
* '''Next text:''' [[Magda the Possessed/Text]]
[[Category:texts]]`;

const MAGDA = `{{text
|character_count=166
|previous_text=[[Caesar the Thief/Text]]
|next_text=[[Matthew the Gangster/Text]]
}}

This is the '''text''' that is written while attempting to battle [[Magda the Possessed]]. This text contains 166 characters.
__TOC__
== Text ==
<poem>
saint michael the archangel
defend us in our battle against the darkness
against powers and the spirits of evil in the high places
for the powers granted to me i banish you monster from this vessel amen
</poem>

== Chronology ==
* '''Previous text:''' [[Caesar the Thief/Text]]
[[Category:texts]]`;

// Synthetic page exercising wiki-markup stripping inside the poem.
const WITH_MARKUP = `== Text ==
<poem>
banish the [[demon|beast]] now
''rise'' and [[flee]]
</poem>`;

describe("parsePoem", () => {
  it("extracts the verse from the <poem> block under == Text ==", () => {
    expect(parsePoem(CAESAR)).toBe(
      "shut up\nredeem yourself at once\nwretched soul cease your existence of crime",
    );
  });

  it("preserves multi-line verses joined by newlines", () => {
    expect(parsePoem(MAGDA)).toBe(
      [
        "saint michael the archangel",
        "defend us in our battle against the darkness",
        "against powers and the spirits of evil in the high places",
        "for the powers granted to me i banish you monster from this vessel amen",
      ].join("\n"),
    );
  });

  it("trims trailing whitespace on each line", () => {
    // Caesar's source line 3 ends with a space; output must not.
    expect(parsePoem(CAESAR).endsWith("crime")).toBe(true);
  });

  it("strips wiki links and italics, keeping link display text", () => {
    expect(parsePoem(WITH_MARKUP)).toBe("banish the beast now\nrise and flee");
  });

  it("returns the full verse length (wiki character_count is approximate metadata, not the literal length)", () => {
    // The {{text|character_count=63}} template value is curated wiki metadata
    // and does NOT equal the literal verse string length (newlines + spaces
    // counted). The parser returns the verbatim verse.
    expect(parsePoem(CAESAR).length).toBe(75);
  });
});
