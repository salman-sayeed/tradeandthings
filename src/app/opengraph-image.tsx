import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

// The site's default Open Graph image (SPEC section 15), drawn once at build time. Pages with
// their own image (products) replace it. Colors are read from the design tokens (CLAUDE.md rule 5).
export const alt = `${siteConfig.name}: lifestyle shopping in Bangladesh`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function token(name: string): string {
  const css = readFileSync(join(process.cwd(), "src/styles/tokens.css"), "utf8");
  const value = new RegExp(`--${name}:\\s*([^;]+);`).exec(css)?.[1]?.trim();
  if (!value) throw new Error(`opengraph-image: token --${name} not found`);
  return value;
}

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center",
          padding: 80, gap: 28, background: token("color-bg-subtle"), color: token("color-text"),
          borderBottom: `24px solid ${token("color-accent")}`,
        }}
      >
        <div style={{ fontSize: 88, fontWeight: 700 }}>{siteConfig.name}</div>
        <div style={{ fontSize: 36, color: token("color-text-muted"), maxWidth: 960 }}>{siteConfig.description}</div>
      </div>
    ),
    size,
  );
}
