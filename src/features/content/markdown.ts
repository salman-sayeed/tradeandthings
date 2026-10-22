// The Markdown subset of the content pages (docs/layouts/CONTENT.md section 3) -> plain data.
// Safe by construction: there is no HTML in the output, only text React escapes, and links are
// kept only for /, https://, mailto: and tel:. Pure, unit-tested.

export type Inline =
  | { kind: "text"; text: string }
  | { kind: "strong"; children: Inline[] }
  | { kind: "em"; children: Inline[] }
  | { kind: "link"; href: string; external: boolean; children: Inline[] };

export type Block =
  | { kind: "heading"; level: 2 | 3; children: Inline[] }
  | { kind: "paragraph"; children: Inline[] }
  | { kind: "list"; ordered: boolean; items: Inline[][] };

const SAFE_HREF = /^(\/(?!\/)|https:\/\/|mailto:|tel:)/i;
const INLINE = /\*\*(.+?)\*\*|\*(?!\s)(.+?)\*|\[([^\]]+)\]\(([^)\s]+)\)/;
const HEADING = /^(#{1,3})\s+(.*)$/;
const BULLET = /^-\s+(.*)$/;
const NUMBERED = /^\d+[.)]\s+(.*)$/;

export function parseInline(text: string): Inline[] {
  const out: Inline[] = [];
  let rest = text;
  while (rest) {
    const m = INLINE.exec(rest);
    if (!m) {
      out.push({ kind: "text", text: rest });
      break;
    }
    if (m.index > 0) out.push({ kind: "text", text: rest.slice(0, m.index) });
    if (m[1] !== undefined) out.push({ kind: "strong", children: parseInline(m[1]) });
    else if (m[2] !== undefined) out.push({ kind: "em", children: parseInline(m[2]) });
    else if (SAFE_HREF.test(m[4]!)) {
      out.push({ kind: "link", href: m[4]!, external: /^https:/i.test(m[4]!), children: parseInline(m[3]!) });
    } else out.push({ kind: "text", text: m[0] }); // unsafe link: shown as typed
    rest = rest.slice(m.index + m[0].length);
  }
  // Join neighbouring text so the output stays small
  return out.reduce<Inline[]>((acc, node) => {
    const last = acc.at(-1);
    if (node.kind === "text" && last?.kind === "text") last.text += node.text;
    else acc.push(node);
    return acc;
  }, []);
}

/** Markdown text -> blocks. A blank line ends a paragraph or list; # and ## are both H2 (the page has the H1). */
export function parseMarkdown(source: string): Block[] {
  const blocks: Block[] = [];
  let paragraph: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;

  const flush = () => {
    if (paragraph.length) blocks.push({ kind: "paragraph", children: parseInline(paragraph.join(" ")) });
    if (list) blocks.push({ kind: "list", ordered: list.ordered, items: list.items.map(parseInline) });
    paragraph = [];
    list = null;
  };

  for (const raw of source.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim();
    if (!line) {
      flush();
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      flush();
      if (heading[2]!.trim()) blocks.push({ kind: "heading", level: heading[1]!.length === 3 ? 3 : 2, children: parseInline(heading[2]!.trim()) });
      continue;
    }
    const bullet = BULLET.exec(line);
    const numbered = bullet ? null : NUMBERED.exec(line);
    const item = bullet ?? numbered;
    if (item) {
      const ordered = !!numbered;
      if (paragraph.length || (list && list.ordered !== ordered)) flush();
      list ??= { ordered, items: [] };
      if (item[1]!.trim()) list.items.push(item[1]!.trim());
      continue;
    }
    if (list) {
      // A plain line right under a list item continues that item
      const items: string[] = list.items;
      if (items.length) items[items.length - 1] += ` ${line}`;
      continue;
    }
    paragraph.push(line);
  }
  flush();
  return blocks;
}

/** Plain text of the first paragraph, for the meta description. */
export function firstParagraphText(blocks: Block[], max: number): string | null {
  const p = blocks.find((b) => b.kind === "paragraph");
  if (!p) return null;
  const text = plainText(p.children).replace(/\s+/g, " ").trim();
  if (text.length <= max) return text || null;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).trimEnd()}…`;
}

function plainText(nodes: Inline[]): string {
  return nodes.map((n) => (n.kind === "text" ? n.text : plainText(n.children))).join("");
}
