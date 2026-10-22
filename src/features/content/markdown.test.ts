import { test } from "node:test";
import assert from "node:assert/strict";
import { firstParagraphText, parseInline, parseMarkdown } from "./markdown.ts";

test("headings, paragraphs and lists", () => {
  const blocks = parseMarkdown("# Top\n\nLine one\nline two\n\n## Sub\n### Small\n- a\n- b\n\n1. one\n2. two");
  assert.deepEqual(blocks.map((b) => b.kind), ["heading", "paragraph", "heading", "heading", "list", "list"]);
  assert.deepEqual(blocks[0], { kind: "heading", level: 2, children: [{ kind: "text", text: "Top" }] });
  assert.deepEqual(blocks[1], { kind: "paragraph", children: [{ kind: "text", text: "Line one line two" }] });
  assert.equal((blocks[3] as { level: number }).level, 3);
  assert.deepEqual(blocks[4], { kind: "list", ordered: false, items: [[{ kind: "text", text: "a" }], [{ kind: "text", text: "b" }]] });
  assert.equal((blocks[5] as { ordered: boolean }).ordered, true);
});

test("bold, italic and safe links", () => {
  assert.deepEqual(parseInline("a **b** *c* [d](/contact)"), [
    { kind: "text", text: "a " },
    { kind: "strong", children: [{ kind: "text", text: "b" }] },
    { kind: "text", text: " " },
    { kind: "em", children: [{ kind: "text", text: "c" }] },
    { kind: "text", text: " " },
    { kind: "link", href: "/contact", external: false, children: [{ kind: "text", text: "d" }] },
  ]);
  assert.equal((parseInline("[x](https://example.com)")[0] as { external: boolean }).external, true);
  assert.equal(parseInline("[x](mailto:a@b.c)")[0]!.kind, "link");
  assert.equal(parseInline("[x](tel:017)")[0]!.kind, "link");
});

test("unsafe links and HTML stay plain text", () => {
  for (const text of ["[x](javascript:alert(1))", "[x](//evil.com)", "[x](http://a.com)", "[x](data:text/html,hi)"]) {
    assert.deepEqual(parseInline(text).map((n) => n.kind), ["text"], text);
  }
  assert.deepEqual(parseMarkdown("<b>hi</b><script>x</script>"), [
    { kind: "paragraph", children: [{ kind: "text", text: "<b>hi</b><script>x</script>" }] },
  ]);
});

test("odd input does not break", () => {
  assert.deepEqual(parseMarkdown(""), []);
  assert.deepEqual(parseMarkdown("#\n-\n"), [{ kind: "paragraph", children: [{ kind: "text", text: "# -" }] }]);
  assert.deepEqual(parseInline("2 * 3 = 6 and **open"), [{ kind: "text", text: "2 * 3 = 6 and **open" }]);
  assert.equal(parseMarkdown("- item\n  more text").length, 1);
});

test("first paragraph as a meta description", () => {
  assert.equal(firstParagraphText(parseMarkdown("## H\n\nHello **there**."), 155), "Hello there.");
  assert.equal(firstParagraphText(parseMarkdown("## Only a heading"), 155), null);
  assert.ok(firstParagraphText(parseMarkdown("word ".repeat(100)), 50)!.length <= 50);
});
