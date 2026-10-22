import type { Block, Inline } from "../markdown";

// Renders parsed Markdown (CONTENT.md section 3). Text only: no dangerouslySetInnerHTML anywhere.

function Inlines({ nodes }: { nodes: Inline[] }) {
  return nodes.map((node, i) => {
    switch (node.kind) {
      case "text":
        return node.text;
      case "strong":
        return <strong key={i} className="font-semibold"><Inlines nodes={node.children} /></strong>;
      case "em":
        return <em key={i}><Inlines nodes={node.children} /></em>;
      case "link":
        return (
          <a
            key={i}
            href={node.href}
            className="text-accent-text underline"
            {...(node.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            <Inlines nodes={node.children} />
          </a>
        );
    }
  });
}

export function MarkdownBody({ blocks }: { blocks: Block[] }) {
  return (
    <div className="flex flex-col gap-4 text-base text-text">
      {blocks.map((block, i) => {
        if (block.kind === "heading") {
          return block.level === 2
            ? <h2 key={i} className="mt-4 text-xl font-semibold"><Inlines nodes={block.children} /></h2>
            : <h3 key={i} className="mt-2 text-lg font-semibold"><Inlines nodes={block.children} /></h3>;
        }
        if (block.kind === "list") {
          const List = block.ordered ? "ol" : "ul";
          return (
            <List key={i} className={`flex flex-col gap-1 pl-6 ${block.ordered ? "list-decimal" : "list-disc"}`}>
              {block.items.map((item, j) => <li key={j}><Inlines nodes={item} /></li>)}
            </List>
          );
        }
        return <p key={i}><Inlines nodes={block.children} /></p>;
      })}
    </div>
  );
}
