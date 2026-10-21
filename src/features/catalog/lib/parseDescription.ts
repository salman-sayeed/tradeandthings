export type DescriptionBlock = { kind: "paragraph"; lines: string[] } | { kind: "list"; items: string[] };

/**
 * Plain-text description -> blocks (PRODUCT-PAGE.md section 9). A blank line starts a new
 * paragraph; lines starting with "- " are bullets. No HTML: React escapes the text.
 */
export function parseDescription(text: string | null): DescriptionBlock[] {
  if (!text) return [];
  const blocks: DescriptionBlock[] = [];
  for (const chunk of text.replace(/\r\n?/g, "\n").split(/\n\s*\n/)) {
    // A blank line always ends the block, so each chunk starts fresh
    let current: DescriptionBlock | null = null;
    for (const raw of chunk.split("\n")) {
      const line = raw.trim();
      const bullet = line.startsWith("- ") ? line.slice(2).trim() : null;
      if (!line || bullet === "") continue;
      if (bullet !== null) {
        if (current?.kind !== "list") blocks.push((current = { kind: "list", items: [] }));
        current.items.push(bullet);
      } else {
        if (current?.kind !== "paragraph") blocks.push((current = { kind: "paragraph", lines: [] }));
        current.lines.push(line);
      }
    }
  }
  return blocks;
}

/** First characters of the description as one plain line (meta description, JSON-LD) */
export function plainSummary(text: string | null, max: number): string | null {
  if (!text) return null;
  const flat = text.replace(/^\s*- /gm, "").replace(/\s+/g, " ").trim();
  if (!flat) return null;
  if (flat.length <= max) return flat;
  const cut = flat.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}
