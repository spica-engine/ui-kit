#!/usr/bin/env node
/**
 * Long-content layout check.
 *
 * Serves the static Storybook build (storybook-static/), opens every story, fills every text
 * node and text input with long sentences and unbroken words, and reports elements whose
 * content spills out of their box (or that widen the page). Stories listed in
 * scripts/overflow-allowlist.json are known/accepted (story decoration, intended overlays…);
 * anything else fails the check.
 *
 *   yarn build-storybook && node scripts/check-overflow.mjs [--update-allowlist] [story-id-filter…]
 *   node scripts/check-overflow.mjs --url http://localhost:6006 <story-id-filter…>   (against a running dev server)
 */
import { createServer } from "node:http";
import { readFile, writeFile, stat } from "node:fs/promises";
import { extname, join, resolve } from "node:path";
import { chromium } from "playwright";

const ROOT = resolve(process.cwd(), "storybook-static");
const ALLOWLIST = resolve(process.cwd(), "scripts/overflow-allowlist.json");
const args = process.argv.slice(2);
const update = args.includes("--update-allowlist");
const urlIndex = args.indexOf("--url");
const devUrl = urlIndex >= 0 ? args[urlIndex + 1] : null;
const filters = args.filter((a, i) => !a.startsWith("--") && i !== urlIndex + 1);

const TYPES = {
  ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css",
  ".json": "application/json", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2",
};

const server = createServer(async (req, res) => {
  try {
    let path = join(ROOT, decodeURIComponent(new URL(req.url, "http://x").pathname));
    if ((await stat(path)).isDirectory()) path = join(path, "index.html");
    res.writeHead(200, { "content-type": TYPES[extname(path)] ?? "application/octet-stream" });
    res.end(await readFile(path));
  } catch {
    res.writeHead(404).end();
  }
});
if (!devUrl) await new Promise((r) => server.listen(0, r));
const base = devUrl ?? `http://localhost:${server.address().port}`;

/** Appends long words/sentences to every text node and text input. */
const STRESS = () => {
  const WORDS = " with a much longer label that keeps going well past the usual width of this component";
  const TOKEN = " averyverylongunbrokenidentifier_without_any_spaces_0123456789abcdef";
  const skip = "script,style,svg,.sb-wrapper,.sb-errordisplay,.sb-nopreview";
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  const texts = [];
  while (walker.nextNode()) {
    const n = walker.currentNode;
    if (!n.parentElement || n.parentElement.closest(skip) || n.nodeValue.trim().length < 2) continue;
    texts.push(n);
  }
  texts.forEach((n, i) => (n.nodeValue += i % 2 ? TOKEN : WORDS + TOKEN));
  for (const el of document.querySelectorAll(
    "input:not([type]),input[type=text],input[type=search],input[type=email],input[type=url],textarea"
  )) {
    const proto = el.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, "value").set.call(el, (el.value || "Value") + WORDS + TOKEN);
    el.dispatchEvent(new Event("input", { bubbles: true }));
  }
};

/** Innermost elements whose content spills out of a visible-overflow box. */
const DETECT = () => {
  const out = [];
  // Real long-content overflow is tens to hundreds of pixels (the stress text adds a 70-character
  // word); a few pixels come from font metrics that differ between macOS and the Linux CI runner.
  const TOLERANCE = 8;
  const skip = "script,style,svg,.sb-wrapper,.sb-errordisplay,.sb-nopreview";
  for (const el of document.body.querySelectorAll("*")) {
    if (el.closest(skip)) continue;
    const cs = getComputedStyle(el);
    if (cs.display === "none" || cs.visibility === "hidden" || el.clientWidth === 0) continue;
    const dx = el.scrollWidth - el.clientWidth;
    const dy = el.scrollHeight - el.clientHeight;
    const hx = cs.overflowX === "visible" && dx > TOLERANCE;
    const hy = cs.overflowY === "visible" && dy > TOLERANCE && cs.height !== "auto" && !["BODY", "HTML"].includes(el.tagName);
    if (hx || hy) out.push({ node: el, dx: hx ? dx : 0, dy: hy ? dy : 0 });
  }
  const inner = out.filter((o) => !out.some((p) => p !== o && o.node.contains(p.node) && p.dx >= o.dx - 2 && p.dy >= o.dy - 2));
  return {
    page: Math.max(0, document.documentElement.scrollWidth - innerWidth - TOLERANCE),
    items: inner.slice(0, 5).map((o) => ({ el: `${o.node.tagName.toLowerCase()}.${[...o.node.classList].join(".")}`.slice(0, 80), dx: o.dx, dy: o.dy })),
  };
};

const index = devUrl
  ? await (await fetch(`${devUrl}/index.json`)).json()
  : JSON.parse(await readFile(join(ROOT, "index.json"), "utf8"));
let ids = Object.entries(index.entries).filter(([, v]) => v.type === "story").map(([k]) => k);
if (filters.length) ids = ids.filter((id) => filters.some((f) => id.includes(f)));

const allowed = new Set(update ? [] : JSON.parse(await readFile(ALLOWLIST, "utf8").catch(() => "[]")));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 860 } });
const offenders = {};
for (const id of ids) {
  await page.goto(`${base}/iframe.html?viewMode=story&id=${id}`);
  await page.waitForTimeout(700);
  await page.evaluate(STRESS);
  await page.waitForTimeout(300);
  const r = await page.evaluate(DETECT);
  if (r.page > 0 || r.items.length) offenders[id] = r;
}
await browser.close();
if (!devUrl) server.close();

const found = Object.keys(offenders);
if (update) {
  await writeFile(ALLOWLIST, JSON.stringify(found.sort(), null, 2) + "\n");
  console.log(`Allowlist updated: ${found.length} stories.`);
  process.exit(0);
}
const fresh = found.filter((id) => !allowed.has(id));
const fixed = [...allowed].filter((id) => ids.includes(id) && !offenders[id]);
for (const id of fresh) console.log(`✗ ${id}`, JSON.stringify(offenders[id]));
if (devUrl && filters.length) for (const id of found.filter((i) => allowed.has(i))) console.log(`· ${id} (allow-listed)`, JSON.stringify(offenders[id]));
if (fixed.length) console.log(`(${fixed.length} allow-listed stories no longer overflow; run with --update-allowlist)`);
console.log(`${ids.length} stories checked, ${found.length} overflow, ${fresh.length} new.`);
process.exit(fresh.length ? 1 : 0);
