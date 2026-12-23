import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { bundleJs, bundleCss, CORE, ASSETS, MODULES, STYLES } from "../scripts/build.mjs";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");
const html = read("index.html");
const app = read("dist/app.js");

test("index.html is a shell that loads the bundles", () => {
  assert.match(html, /dist\/styles\.css/);
  assert.match(html, /dist\/app\.js/);
  assert.doesNotMatch(html, /base64/, "no inlined blobs in the shell");
  assert.ok(html.length < 80_000, `shell is ${html.length} bytes`);
});

test("dist/ matches a fresh build (run npm run build if this fails)", () => {
  assert.equal(app, bundleJs());
  assert.equal(read("dist/styles.css"), bundleCss());
});

test("every source module exists and is bundled", () => {
  for (const f of [...CORE, ...ASSETS, ...MODULES, ...STYLES]) {
    assert.ok(existsSync(new URL("../" + f, import.meta.url)), f);
  }
  for (const f of [...CORE, ...MODULES]) assert.ok(app.includes(`===== ${f} =====`), f);
});

test("core modules only export top-level declarations (bundler contract)", () => {
  for (const f of [...CORE, ...ASSETS]) {
    for (const line of read(f).split("\n")) {
      if (line.startsWith("export")) {
        assert.match(line, /^export (function|const|var) /, `${f}: ${line}`);
      }
    }
  }
});

test("every element id the JS looks up exists in the HTML", () => {
  // Static ids from the shell + ids the JS itself creates via innerHTML
  // (sosCopy, handoverCopy, teleToDriver, qr-<n> cards).
  const ids = new Set([
    ...[...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]),
    ...[...app.matchAll(/ id=\\?"([A-Za-z0-9_-]+)\\?"/g)].map((m) => m[1]),
  ]);
  const lookedUp = new Set([...app.matchAll(/\$\("([A-Za-z0-9_-]+)"\)/g)].map((m) => m[1]));
  const dynamic = new Set(["qr-"]); // generated per-child ids
  const missing = [...lookedUp].filter((id) => !ids.has(id) && ![...dynamic].some((d) => id.startsWith(d)));
  assert.deepEqual(missing, []);
});

test("honest-claims guardrails stay in the shipped page", () => {
  assert.doesNotMatch(html + app, /Pahunch/, "old name must not return");
  assert.match(html, /Every child accounted for\. Every morning\./);
  assert.match(html, /₹299/);
  assert.match(html, /₹199/);
  assert.match(html, /No child face recognition|no child face recognition/);
});

test("English UI by default, Hinglish scoped to parent alerts", () => {
  assert.match(html, /data-lang="en" type="button" aria-pressed="true">English/);
  assert.match(html, /data-lang="hi" type="button" aria-pressed="false">Hinglish/);
  assert.match(app, /lang="en"/);
  assert.match(app, /Namaste .*bus mein board nahi hue\/hui hain/);
});

test("real hero photo, credited; no internal copy-pitch control", () => {
  assert.match(html, /no AI illustration/);
  assert.match(html, /NEOSiAM 18\+ via Pexels/);
  assert.doesNotMatch(html + app, /copyPitchBtn|copyMsg|Copy the one-line pitch/);
  assert.doesNotMatch(html, /Illustration of children boarding/);
});
