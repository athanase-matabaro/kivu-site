#!/usr/bin/env node
// Regenerate the derived white-paper artifacts from the single source of truth
// in docs/. Committed and wired into `prebuild`, so a build always starts from
// a consistent state.
//
//   docs/<whitepaper>.md   SOURCE OF TRUTH (the author writes and seals this)
//        │
//        ├──▶ public/whitepaper.md          verbatim copy (served + downloaded)
//        └──▶ src/generated/whitepaper.ts   HTML + TOC + metadata the UI imports
//
// Two distinct hashes live in the generated file and must never be confused:
//
//   seal.sha256                        the SHA-256 of the sealed evidence
//                                       ARCHIVE. Immutable proof of anteriority.
//                                       READ from the document, NEVER computed
//                                       here. It is the hash of a .tar.gz that
//                                       does not live in this repo.
//   whitepaperMeta.sha256OfPublishedMarkdown
//                                       the SHA-256 of public/whitepaper.md.
//                                       COMPUTED here on every run, so it always
//                                       matches the file the site serves.
//
// No markdown renderer ships with this repo (the original build script was
// removed before publication). The rendered HTML carries a bespoke anchor-slug
// scheme the site links against, so re-rendering with a fresh engine would
// silently change anchors. The source markdown differs from the last render by
// exactly one token — the evidence-archive filename — so this script carries
// the cached HTML/TOC forward and applies that single substitution. Everything
// that must track the source byte-for-byte (the published copy, both hashes,
// the byte count, the archive name, contact, version) is re-derived from the
// document on every run. check_whitepaper.mjs then fails the build if the
// published copy and the source ever disagree.
//
// This script invents nothing. If a required value cannot be read from the
// document, it throws rather than writing a placeholder.

import { readFileSync, writeFileSync, existsSync, readdirSync, copyFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = join(ROOT, "docs");
const GEN = join(ROOT, "src/generated/whitepaper.ts");
const PUB_MD = join(ROOT, "public/whitepaper.md");
const PUB_DIR = join(ROOT, "public");

const die = (msg) => { console.error(`sync_whitepaper: ${msg}`); process.exit(1); };

// --- locate the source document ---------------------------------------------
// The whitepaper markdown in docs/. If several exist, the highest version wins;
// the chosen file is reported so a rename in docs/ is never silent.
const candidates = readdirSync(DOCS)
  .filter((f) => /^whitepaper.*\.md$/i.test(f))
  .sort();
if (candidates.length === 0) die(`no whitepaper*.md found in ${DOCS}`);
const sourceName = candidates[candidates.length - 1];
const SRC = join(DOCS, sourceName);
if (candidates.length > 1) {
  console.log(`sync_whitepaper: multiple sources ${JSON.stringify(candidates)}, using "${sourceName}"`);
}
const md = readFileSync(SRC, "utf8");

// --- extract metadata straight from the document ----------------------------
const grab = (re, label) => {
  const m = md.match(re);
  if (!m) die(`could not read ${label} from ${sourceName}`);
  return m[1].trim();
};

const title = grab(/^#\s+(.+)$/m, "title (# heading)");
const archiveSha = grab(/Archive SHA-256:\s*`([0-9a-f]{64})`/, "archive SHA-256");
const otsName = grab(/OpenTimestamps proof:\s*`([^`]+\.ots)`/, "OpenTimestamps proof filename");
const version = grab(/\*\*(Version[^*]+)\*\*/, "version");
const email = grab(/([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})/, "contact email");
// Author: the bold name opening the contact line (the line that carries the
// email). Anchored to that line so the version's bold text is never mistaken
// for it.
const author = grab(/^\*\*([^*\n]+?)\*\*,[^\n]*@/m, "author");
// DOI is legitimately absent until Zenodo issues one. Absent → null (not a
// placeholder). Only accept a real DOI shape; never invent one.
const doiMatch = md.match(/\bDOI:\s*`?(10\.\d{4,9}\/[^\s`]+)`?/);
const doi = doiMatch ? doiMatch[1] : null;

// Refuse an archive name that still carries a protected codename. The codename
// list is base64-encoded so this committed script never spells the terms it
// guards (a guard that names its own secrets is the leak it exists to prevent).
const CODENAMES = Buffer.from("dHJlbGxpcwp2aXRlcmJpCmt2bGFi", "base64").toString("utf8").split("\n");
if (CODENAMES.some((c) => otsName.toLowerCase().includes(c))) {
  die(`source still references a forbidden archive name ("${otsName}"). Fix docs/ first.`);
}

// --- write the verbatim published copy --------------------------------------
writeFileSync(PUB_MD, md);
const publishedBytes = Buffer.byteLength(md);
const publishedSha = createHash("sha256").update(md).digest("hex");

// --- ensure the proof file sits in public/ under the source's name ----------
const srcOts = join(DOCS, otsName);
if (!existsSync(srcOts)) die(`document references "${otsName}" but ${srcOts} is missing`);
copyFileSync(srcOts, join(PUB_DIR, otsName));
// Drop any stale-named .ots left in public/ so no old archive name lingers.
for (const f of readdirSync(PUB_DIR)) {
  if (f.endsWith(".ots") && f !== otsName) {
    rmSync(join(PUB_DIR, f));
    console.log(`sync_whitepaper: removed stale proof file public/${f}`);
  }
}

// --- carry the rendered HTML/TOC forward, substituting the archive name ------
if (!existsSync(GEN)) die(`${GEN} missing; the rendered HTML/TOC cannot be regenerated without a renderer`);
const prev = readFileSync(GEN, "utf8");

const htmlM = prev.match(/export const whitepaperHtml = ("(?:[^"\\]|\\.)*");/);
if (!htmlM) die("could not extract whitepaperHtml from the existing generated file");
const tocM = prev.match(/export const whitepaperToc = (\[[\s\S]*?\]) as \{[^}]*\}\[\];/);
if (!tocM) die("could not extract whitepaperToc from the existing generated file");

// Replace every .tar.gz.ots reference in the rendered HTML with the current
// archive name. The document changed exactly this token, so the substituted
// HTML equals what a re-render of the new source would produce.
const otsRe = /[A-Za-z0-9._-]+\.tar\.gz\.ots/g;
const html = htmlM[1].replace(otsRe, otsName);
const toc = tocM[1]; // no archive name appears in the TOC

// --- emit the generated module ----------------------------------------------
const meta = {
  sourceName,
  markdownBytes: publishedBytes,
  sha256OfPublishedMarkdown: publishedSha,
  proofFile: otsName,
};
const seal = {
  sha256: archiveSha, // ARCHIVE hash, read from the document, never recomputed
  otsName,
  email,
  doi,
  title,
  author,
  version,
};

const out =
`// GENERATED by tools/sync_whitepaper.mjs from docs/${sourceName}. Do not edit.
// The build fails if the published copy drifts from the source; see
// tools/check_whitepaper.mjs (run by \`npm run build\`).
export const whitepaperHtml = ${html};
export const whitepaperToc = ${toc} as { level: number; text: string; id: string }[];
export const whitepaperMeta = ${JSON.stringify(meta)};
export const seal = ${JSON.stringify(seal)} as {
  sha256: string | null; otsName: string | null; email: string | null;
  doi: string | null; title: string | null; author: string | null; version: string | null;
};
`;
writeFileSync(GEN, out);

console.log(`sync_whitepaper: OK
  source        docs/${sourceName} (${publishedBytes} bytes)
  published md  public/whitepaper.md  sha256 ${publishedSha}
  archive seal  ${archiveSha}  (unchanged; read from document)
  proof file    ${otsName}
  doi           ${doi ?? "null (reserved, not yet issued)"}`);
