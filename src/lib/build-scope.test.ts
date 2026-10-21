import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

// scripts/ignore-build.sh rebuilds only the admin project for admin files and only the shop for
// shop features. That holds only while the two halves do not import each other; this test
// fails when a new import crosses over (then update the script's list, and this test).

const root = process.cwd();
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : [],
  );
const isAdmin = (f: string) => /^src\/(app\/admin|features\/admin|app\/api\/cron)\//.test(f);
const imports = (f: string) => [...readFileSync(f, "utf8").matchAll(/from\s+["'](@\/features\/[^"']+)["']/g)].map((m) => m[1]!);

test("admin code imports no shop feature", () => {
  for (const file of files(join(root, "src")).map((f) => relative(root, f)).filter(isAdmin)) {
    for (const spec of imports(file)) assert.match(spec, /^@\/features\/admin\//, `${file} imports ${spec}`);
  }
});

test("shop code imports from the admin only the order alerts (listed as shared in the script)", () => {
  for (const file of files(join(root, "src")).map((f) => relative(root, f)).filter((f) => !isAdmin(f))) {
    for (const spec of imports(file).filter((s) => s.startsWith("@/features/admin/"))) {
      assert.match(spec, /^@\/features\/admin\/alerts\//, `${file} imports ${spec}`);
    }
  }
});
