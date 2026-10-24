import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { siteConfig } from "@/config/site";

// The site's default Open Graph image (SPEC section 15), drawn once at build time. Pages with
// their own image (products) replace it. Colors are read from the design tokens (CLAUDE.md rule 5);
// the light logo file sits on the dark background.
export const alt = `${siteConfig.name}: lifestyle shopping in Bangladesh`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

function token(name: string): string {
  const css = readFileSync(join(process.cwd(), "src/styles/tokens.css"), "utf8");
  const value = new RegExp(`--${name}:\\s*([^;]+);`).exec(css)?.[1]?.trim();
  if (!value) throw new Error(`opengraph-image: token --${name} not found`);
  return value;
}

// public/brand/logo-light.png is 474 x 180, drawn at its own size so it stays sharp.
const LOGO = { width: 474, height: 180 };

export default function OpengraphImage() {
  const logo = `data:image/png;base64,${readFileSync(join(process.cwd(), "public/brand/logo-light.png")).toString("base64")}`;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center",
          padding: 80, gap: 28, background: token("color-text"), color: token("color-on-dark"),
          borderBottom: `24px solid ${token("color-accent")}`,
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt={siteConfig.name} width={LOGO.width} height={LOGO.height} />
        <div style={{ fontSize: 36, maxWidth: 960 }}>{siteConfig.description}</div>
      </div>
    ),
    size,
  );
}
