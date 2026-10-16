import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";

// ADMIN.md section 1: every admin page and server action checks role AND aal2 itself; the
// proxy alone is not enough. This test fails when a new page or action forgets requireStaff().

const root = process.cwd();
const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)],
  );

// The only code allowed to run before two-factor is done: the login steps themselves.
const PRE_2FA_PAGES = ["src/app/admin/login/page.tsx", "src/app/admin/login/verify/page.tsx", "src/app/admin/login/set-password/page.tsx"];
const PRE_2FA_ACTIONS = ["src/features/admin/server/login.ts"];

test("every admin page calls requireStaff()", () => {
  const pages = files(join(root, "src/app/admin"))
    .filter((f) => /\/page\.tsx?$/.test(f))
    .map((f) => relative(root, f));
  assert.ok(pages.length > 0);
  for (const page of pages) {
    if (PRE_2FA_PAGES.includes(page)) continue;
    assert.match(readFileSync(page, "utf8"), /await requireStaff\(/, `${page} must call requireStaff()`);
  }
});

test("every admin server action calls requireStaff()", () => {
  const dirs = [join(root, "src/features/admin"), join(root, "src/app/admin")];
  const actionFiles = dirs
    .flatMap(files)
    .filter((f) => /\.tsx?$/.test(f) && /^\s*["']use server["']/.test(readFileSync(f, "utf8")))
    .map((f) => relative(root, f))
    .filter((f) => !PRE_2FA_ACTIONS.includes(f));

  for (const file of actionFiles) {
    const source = readFileSync(file, "utf8");
    // Split at each exported function; each body must start its work with requireStaff().
    const bodies = source.split(/export\s+(?:async\s+)?function\s+/).slice(1);
    for (const body of bodies) {
      const name = body.slice(0, body.indexOf("("));
      assert.match(body, /await requireStaff\(/, `${file}: action ${name} must call requireStaff()`);
    }
  }
});

test("the login steps check the session themselves", () => {
  const login = readFileSync("src/features/admin/server/login.ts", "utf8");
  assert.match(login, /export async function verifyCode[\s\S]*?await requirePasswordStep\(\)/);
});
