#!/usr/bin/env node
// Fail the build unless the three white-paper artifacts agree. Committed and
// run by `npm run build` after the prebuild sync, so a divergent state can
// never ship.
//
// Enforced invariants:
//   1. public/whitepaper.md is byte-identical to the source in docs/.
//   2. whitepaperMeta.sha256OfPublishedMarkdown == sha256sum(public/whitepaper.md)
//      and markdownBytes == its byte length. This is the PUBLISHED-MARKDOWN
//      hash: it tracks the served file.
//   3. seal.sha256 == the "Archive SHA-256" printed in the document. This is the
//      immutable ARCHIVE hash; the check confirms the site still shows the
//      sealed value, and never recomputes it.
//   4. proofFile == seal.otsName == the OpenTimestamps filename in the document,
//      and that file exists in public/.
//   5. No forbidden archive codename survives in the derived files.

import { readFileSync, existsSync, readdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "./render_markdown.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = join(ROOT, "docs");
const GEN = join(ROOT, "src/generated/whitepaper.ts");
const PUB_MD = join(ROOT, "public/whitepaper.md");
const PUB_DIR = join(ROOT, "public");

const fails = [];
const fail = (m) => fails.push(m);
const sha256 = (buf) => createHash("sha256").update(buf).digest("hex");

// Locate the source the same way sync does.
const candidates = readdirSync(DOCS).filter((f) => /^whitepaper.*\.md$/i.test(f)).sort();
if (candidates.length === 0) { console.error("check_whitepaper: no whitepaper*.md in docs/"); process.exit(1); }
const sourceName = candidates[candidates.length - 1];
const srcBuf = readFileSync(join(DOCS, sourceName));
const md = srcBuf.toString("utf8");

// (1) published copy identical to source
if (!existsSync(PUB_MD)) fail("public/whitepaper.md is missing");
const pubBuf = existsSync(PUB_MD) ? readFileSync(PUB_MD) : Buffer.alloc(0);
if (!pubBuf.equals(srcBuf)) fail(`public/whitepaper.md differs from docs/${sourceName} (run: node tools/sync_whitepaper.mjs)`);

// Parse the generated module's metadata objects.
const gen = readFileSync(GEN, "utf8");
const parse = (name) => {
  const m = gen.match(new RegExp(`export const ${name} = (\\{[\\s\\S]*?\\})(?: as|;)`));
  if (!m) { fail(`could not parse ${name} from generated file`); return {}; }
  try { return JSON.parse(m[1]); } catch { fail(`${name} is not valid JSON`); return {}; }
};
const meta = parse("whitepaperMeta");
const seal = parse("seal");

// (2) published-markdown hash tracks the served file
const pubSha = sha256(pubBuf);
if (meta.sha256OfPublishedMarkdown !== pubSha)
  fail(`sha256OfPublishedMarkdown (${meta.sha256OfPublishedMarkdown}) != sha256sum(public/whitepaper.md) (${pubSha})`);
if (meta.markdownBytes !== pubBuf.length)
  fail(`markdownBytes (${meta.markdownBytes}) != public/whitepaper.md byte length (${pubBuf.length})`);

// (3) archive seal matches the document, and is never recomputed
const srcArchive = (md.match(/Archive SHA-256:\s*`([0-9a-f]{64})`/) || [])[1];
if (!srcArchive) fail(`could not read Archive SHA-256 from docs/${sourceName}`);
else if (seal.sha256 !== srcArchive)
  fail(`seal.sha256 (${seal.sha256}) != Archive SHA-256 in document (${srcArchive})`);
if (seal.sha256 === pubSha)
  fail("seal.sha256 equals the published-markdown hash — the archive seal must be a distinct value");

// (4) proof filename agrees everywhere and the file exists
const srcOts = (md.match(/OpenTimestamps proof:\s*`([^`]+\.ots)`/) || [])[1];
if (!srcOts) fail(`could not read OpenTimestamps proof filename from docs/${sourceName}`);
if (meta.proofFile !== srcOts) fail(`whitepaperMeta.proofFile (${meta.proofFile}) != document (${srcOts})`);
if (seal.otsName !== srcOts) fail(`seal.otsName (${seal.otsName}) != document (${srcOts})`);
if (srcOts && !existsSync(join(PUB_DIR, srcOts))) fail(`proof file public/${srcOts} is missing`);

// (4b) the rendered HTML and TOC still match a fresh render of the source, so a
// prose edit in docs/ can never ship with a stale rendered body.
{
  const { html: freshHtml, toc: freshToc } = render(md);
  const htmlM = gen.match(/export const whitepaperHtml = ("(?:[^"\\]|\\.)*");/);
  const tocM = gen.match(/export const whitepaperToc = (\[[\s\S]*?\]) as \{[^}]*\}\[\];/);
  if (!htmlM) fail("could not parse whitepaperHtml from generated file");
  else if (JSON.parse(htmlM[1]) !== freshHtml)
    fail(`whitepaperHtml is stale against docs/${sourceName} (run: node tools/sync_whitepaper.mjs)`);
  if (!tocM) fail("could not parse whitepaperToc from generated file");
  else if (JSON.stringify(JSON.parse(tocM[1])) !== JSON.stringify(freshToc))
    fail(`whitepaperToc is stale against docs/${sourceName} (run: node tools/sync_whitepaper.mjs)`);
}

// (5) no forbidden codename survives in the derived files. The codename list is
// base64-encoded so this committed script never spells the terms it guards.
const codenameRe = new RegExp(
  Buffer.from("dHJlbGxpcwp2aXRlcmJpCmt2bGFi", "base64").toString("utf8").split("\n").join("|"),
  "i",
);
for (const [label, buf] of [["src/generated/whitepaper.ts", gen], ["public/whitepaper.md", md]]) {
  if (codenameRe.test(buf)) fail(`forbidden codename found in ${label}`);
}

if (fails.length) {
  console.error("check_whitepaper: FAILED\n" + fails.map((f) => "  - " + f).join("\n"));
  process.exit(1);
}
console.log(`check_whitepaper: OK
  source            docs/${sourceName}
  published md      identical to source, ${pubBuf.length} bytes
  published hash    ${pubSha}  (== sha256sum public/whitepaper.md)
  archive seal      ${seal.sha256}  (== document, immutable, distinct)
  proof file        ${srcOts}  (present in public/)`);
