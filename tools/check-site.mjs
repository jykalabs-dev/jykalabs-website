// Checks the published files in docs/ without a browser or any dependency:
// - every page has unique ids, and every internal link, anchor and asset it points to exists;
// - the contact form still posts to Web3Forms with the same field names and topics;
// - titles and share tags carry the approved wording, and the share image query is current;
// - nothing in docs/media is left unreferenced, and no banned word reaches the public pages.
// Run: node tools/check-site.mjs   (exits 1 on any failure)
import { readFileSync, existsSync, readdirSync, statSync } from "node:fs";
import { join, dirname, relative, posix } from "node:path";
import { fileURLToPath } from "node:url";

const DOCS = join(dirname(fileURLToPath(import.meta.url)), "..", "docs");
const failures = [];
const fail = (msg) => failures.push(msg);

const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : [p];
});
const files = walk(DOCS);
const pages = files.filter((f) => f.endsWith(".html"));
const read = (f) => readFileSync(f, "utf8");
const rel = (f) => relative(DOCS, f).split("\\").join("/");

// The page at a site path, the way GitHub Pages serves it ("/" -> index.html, "/about/" -> about/index.html).
const pageFor = (sitePath) => {
  let p = sitePath.replace(/^\//, "");
  if (p === "" || p.endsWith("/")) p += "index.html";
  const full = join(DOCS, p);
  if (existsSync(full) && statSync(full).isFile()) return full;
  if (existsSync(join(full, "index.html"))) return join(full, "index.html");
  return null;
};
const idsOf = (html) => [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
const strip = (html) => html.replace(/<!--[\s\S]*?-->/g, "");

// ---------- Every page: ids, links, anchors, assets ----------
for (const page of pages) {
  const html = strip(read(page));
  const name = rel(page);
  const ids = idsOf(html);
  const dupes = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dupes.length) fail(`${name}: duplicate id(s) ${[...new Set(dupes)].join(", ")}`);

  // 404.html is served at any depth, so its links must start from the site root.
  const sitePathOfPage = "/" + name.replace(/index\.html$/, "");
  const refs = [
    ...[...html.matchAll(/\s(?:href|src|poster)="([^"]+)"/g)].map((m) => m[1]),
    ...[...html.matchAll(/\ssrcset="([^"]+)"/g)].flatMap((m) => m[1].split(",").map((s) => s.trim().split(/\s+/)[0])),
    ...[...html.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1].replace(/['"]/g, "")),
  ];
  for (const ref of refs) {
    if (/^(https?:|mailto:|tel:|data:|javascript:)/.test(ref)) continue;
    if (name === "404.html" && !ref.startsWith("/") && !ref.startsWith("#")) fail(`404.html: link "${ref}" must start from the site root`);
    const [path, hash] = ref.split("#");
    const target = path === "" ? page : pageFor(posix.resolve(posix.dirname(sitePathOfPage + "x"), path));
    if (!target) { fail(`${name}: "${ref}" points to nothing`); continue; }
    if (hash && target.endsWith(".html") && !idsOf(strip(read(target))).includes(hash)) fail(`${name}: "${ref}" has no #${hash} on ${rel(target)}`);
  }
}

// ---------- Pages that must exist ----------
const home = join(DOCS, "index.html");
const about = join(DOCS, "about", "index.html");
if (!existsSync(about)) fail("about/index.html is missing");
const sitemap = read(join(DOCS, "sitemap.xml"));
for (const loc of ["https://jykalabs.com/", "https://jykalabs.com/about/"]) {
  if (!sitemap.includes(`<loc>${loc}</loc>`)) fail(`sitemap.xml: missing ${loc}`);
}

// ---------- Contact form contract (Web3Forms; same fields as before) ----------
const homeHtml = strip(read(home));
const form = homeHtml.match(/<form[^>]*id="contact-form"[\s\S]*?<\/form>/)?.[0] ?? "";
if (!form) fail("index.html: contact form #contact-form is missing");
if (!/action="https:\/\/api\.web3forms\.com\/submit"/.test(form)) fail("index.html: form no longer posts to Web3Forms");
if (!/method="post"/.test(form)) fail("index.html: form method is not post");
const names = [...form.matchAll(/\sname="([^"]+)"/g)].map((m) => m[1]);
for (const n of ["access_key", "subject", "from_name", "redirect", "botcheck", "name", "email", "organisation", "topic", "message"]) {
  if (!names.includes(n)) fail(`index.html: form field "${n}" is missing`);
}
if (!/name="redirect" value="https:\/\/jykalabs\.com\/thanks\.html"/.test(form)) fail("index.html: the no-JavaScript redirect changed");
const topics = [...form.matchAll(/<option>([^<]+)<\/option>/g)].map((m) => m[1]);
const TOPICS = ["Our products", "Partnership or investment", "Joining Jyka Labs", "Something else"];
if (topics.join("|") !== TOPICS.join("|")) fail(`index.html: topics changed (${topics.join(", ")})`);
for (const m of homeHtml.matchAll(/data-topic="([^"]+)"/g)) if (!TOPICS.includes(m[1])) fail(`index.html: data-topic "${m[1]}" is not a form topic`);
if (!form.includes("We use your details only to reply to your message.")) fail("index.html: the privacy line under the form changed");

// ---------- Approved wording in the head (content brief section 10) ----------
const meta = (html, attr, key) => html.match(new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`))?.[1];
const title = (html) => html.match(/<title>([^<]*)<\/title>/)?.[1];
const expectHead = (file, want) => {
  if (!existsSync(file)) return;
  const html = read(file);
  const got = {
    title: title(html),
    description: meta(html, "name", "description"),
    "og:title": meta(html, "property", "og:title"),
    "og:description": meta(html, "property", "og:description"),
    "og:image:alt": meta(html, "property", "og:image:alt"),
    "twitter:title": meta(html, "name", "twitter:title"),
    "twitter:description": meta(html, "name", "twitter:description"),
    "og:image": meta(html, "property", "og:image"),
    "twitter:image": meta(html, "name", "twitter:image"),
  };
  for (const [k, v] of Object.entries(want)) if (got[k] !== v) fail(`${rel(file)}: ${k} is "${got[k]}", expected "${v}"`);
};
const HOME_DESC = "Jyka Labs LLP is an Indian product company. We study work still done on paper and by phone call, and build software products for it: OneMuster and ThandiMandi.";
const OG = "https://jykalabs.com/og-image.png?v=4";
expectHead(home, {
  title: "Jyka Labs | Software for work still done on paper",
  description: HOME_DESC,
  "og:title": "Jyka Labs: software for work still done on paper and phone calls",
  "og:description": "An Indian product company. We study how everyday work is done and build software products for it: OneMuster and ThandiMandi.",
  "og:image:alt": "Jyka Labs: software for work still done on paper and phone calls.",
  "twitter:title": "Jyka Labs: software for work still done on paper and phone calls",
  "twitter:description": "An Indian product company. We study how everyday work is done and build software products for it: OneMuster and ThandiMandi.",
  "og:image": OG,
  "twitter:image": OG,
});
expectHead(about, {
  title: "About Jyka Labs | Jyka Labs LLP",
  description: "Who Jyka Labs is, the problems we work on, what is new in OneMuster and ThandiMandi, their stage, and how we work. Jyka Labs LLP.",
  "og:title": "About Jyka Labs",
  "og:description": "A product company that builds and runs its own software: OneMuster for private security, ThandiMandi for cold storage.",
  "og:image": OG,
});
const ld = read(home).match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)?.[1];
try {
  const org = JSON.parse(ld ?? "");
  if (org.legalName !== "Jyka Labs LLP") fail("index.html: JSON-LD legalName is not Jyka Labs LLP");
  if (org.description !== HOME_DESC) fail("index.html: JSON-LD description does not match the meta description");
  for (const k of ["founder", "employee", "member", "address", "location"]) if (k in org) fail(`index.html: JSON-LD must not carry ${k}`);
} catch { fail("index.html: JSON-LD is missing or not valid JSON"); }

// ---------- Nothing unreferenced in docs/media; no banned words ----------
const everything = pages.map(read).join("\n") + read(join(DOCS, "styles.css")) + read(join(DOCS, "main.js"));
for (const f of files.filter((f) => rel(f).startsWith("media/"))) {
  if (!everything.includes(rel(f))) fail(`${rel(f)} is not used by any page`);
}
const BANNED = [/TruePresence/i, /guarantee/i, /seamless/i, /cutting-edge/i, /world-class/i, /revolutionary/i, /enterprise-grade/i, /at scale/i, /trusted by/i, /AI-powered/i, /\bproof\b/i, /\bclients?\b/i, /end-to-end/i];
for (const page of pages) {
  const text = strip(read(page)).replace(/<script[\s\S]*?<\/script>/g, "").replace(/<[^>]+>/g, " ");
  for (const re of BANNED) if (re.test(text)) fail(`${rel(page)}: contains "${text.match(re)[0]}"`);
}

if (failures.length) {
  console.log(failures.map((f) => `FAIL  ${f}`).join("\n"));
  console.log(`\n${failures.length} check(s) failed`);
  process.exit(1);
}
console.log(`All site checks pass (${pages.length} pages)`);
