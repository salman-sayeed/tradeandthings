import { test } from "node:test";
import assert from "node:assert/strict";
import { checkHeroSize, heroOutputSizes } from "./hero-rules.ts";

test("recommended sizes pass with no warning", () => {
  assert.deepEqual(checkHeroSize("hero-desktop", 1920, 1080), { ok: true, warning: null });
  assert.deepEqual(checkHeroSize("hero-mobile", 1080, 1920), { ok: true, warning: null });
  assert.deepEqual(checkHeroSize("hero-desktop", 3840, 2160), { ok: true, warning: null }, "larger is fine");
});

test("too narrow is refused and the message shows the detected size", () => {
  const desktop = checkHeroSize("hero-desktop", 1500, 844);
  assert.equal(desktop.ok, false);
  assert.ok(!desktop.ok && desktop.error.startsWith("Got 1500 x 844 px; desktop needs at least 1600 px wide"));
  const mobile = checkHeroSize("hero-mobile", 899, 1600);
  assert.ok(!mobile.ok && mobile.error.startsWith("Got 899 x 1600 px; mobile needs at least 900 px wide"));
});

test("between the minimum and the recommended size saves with a warning", () => {
  const desktop = checkHeroSize("hero-desktop", 1700, 956);
  assert.ok(desktop.ok && desktop.warning?.startsWith("Got 1700 x 956 px; saved, but 1920 x 1080 px is recommended"));
  assert.ok(checkHeroSize("hero-desktop", 1600, 900).ok, "exactly the minimum is allowed");
  const mobile = checkHeroSize("hero-mobile", 900, 1600);
  assert.ok(mobile.ok && mobile.warning?.includes("1080 x 1920"));
});

test("the wrong orientation says which slot to use", () => {
  const portrait = checkHeroSize("hero-desktop", 1080, 1920);
  assert.ok(!portrait.ok && portrait.error.includes("This looks like a portrait photo; use it as the mobile image"));
  assert.ok(portrait.error.includes("Got 1080 x 1920 px"));
  const landscape = checkHeroSize("hero-mobile", 1920, 1080);
  assert.ok(!landscape.ok && landscape.error.includes("This looks like a landscape photo; use it as the desktop image"));
  assert.equal(checkHeroSize("hero-desktop", 2000, 2000).ok, false, "square is neither");
  assert.equal(checkHeroSize("hero-mobile", 2000, 2000).ok, false, "square is neither");
});

test("outputs keep the source ratio and are never upscaled", () => {
  assert.deepEqual(heroOutputSizes("hero-desktop", 3840, 2160).map((s) => [s.width, s.height]), [[1920, 1080], [1280, 720]]);
  assert.deepEqual(heroOutputSizes("hero-desktop", 1700, 956).map((s) => [s.width, s.height]), [[1700, 956], [1280, 720]]);
  assert.deepEqual(heroOutputSizes("hero-mobile", 1080, 2340).map((s) => [s.width, s.height]), [[1080, 2340], [720, 1560]]);
  assert.deepEqual(heroOutputSizes("hero-mobile", 900, 1600).map((s) => s.width), [900, 720]);
  assert.deepEqual(heroOutputSizes("hero-desktop", 1920, 1080).map((s) => s.maxBytes), [250 * 1024, 130 * 1024]);
});
