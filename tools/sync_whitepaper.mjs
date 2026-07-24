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
// Everything is re-derived from the document on every run: the published copy,
// the rendered HTML and its table of contents, both hashes, the byte count, the
// archive name, the DOI, contact and version. Nothing is cached, so a prose
// edit in docs/ reaches the site rather than leaving the rendered body stale
// behind the served markdown. The renderer lives in render_markdown.mjs and is
// validated byte-for-byte against a previously committed render.
// check_whitepaper.mjs then fails the build if any of it drifts.
//
// This script invents nothing. If a required value cannot be read from the
// document, it throws rather than writing a placeholder.

import { readFileSync, writeFileSync, existsSync, readdirSync, copyFileSync, rmSync } from "node:fs";
import { createHash } from "node:crypto";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { render } from "./render_markdown.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DOCS = join(ROOT, "docs");
const GEN = join(ROOT, "src/generated/whitepaper.ts");
const PUB_MD = join(ROOT, "public/whitepaper.md");
const PUB_DIR = join(ROOT, "public");
const CITATION = join(ROOT, "CITATION.cff");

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
// Author: from the canonical "**Author:**" header field, taking the name up to
// the first comma (affiliation and city follow it). Falls back to the bold name
// opening the contact block if the header field is ever dropped.
const author = md.match(/^\*\*Author:\*\*\s*([^,\n]+)/m)
  ? grab(/^\*\*Author:\*\*\s*([^,\n]+)/m, "author")
  : grab(/^\*\*([A-Z][^*\n]+?)\*\*,/m, "author");
// DOI is legitimately absent until Zenodo issues one. Absent → null (not a
// placeholder). Only accept a real DOI shape; never invent one.
// Tolerates every form the document may use on the DOI line: bare, in
// backticks, bold-wrapped, or as a markdown link — e.g.
//   DOI: 10.5281/zenodo.1234567
//   **DOI:** `10.5281/zenodo.1234567`
//   **DOI:** [10.5281/zenodo.1234567](https://doi.org/10.5281/zenodo.1234567)
const doiMatch = md.match(/\bDOI\b[^\n]*?(10\.\d{4,9}\/[^\s\]`)<>]+)/i);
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

// --- render the document ----------------------------------------------------
// Rendered fresh from the source on every run, so a prose edit in docs/ reaches
// the site instead of leaving a stale HTML body behind the served markdown.
// render_markdown.mjs is validated byte-for-byte against the previously
// committed render; see the note at the top of that file.
const rendered = render(md);
const html = JSON.stringify(rendered.html);
const toc = JSON.stringify(rendered.toc);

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

// --- keep CITATION.cff's DOI derived from the document ----------------------
// The citation file is otherwise hand-maintained, but the DOI must never be
// typed in twice: a stale doi: line here would feed GitHub's citation export
// and every "Cite this repository" consumer with a wrong identifier.
let citationDoiState = "no CITATION.cff";
if (existsSync(CITATION)) {
  const before = readFileSync(CITATION, "utf8");
  let after = before;
  if (doi) {
    after = /^doi:.*$/m.test(before)
      ? before.replace(/^doi:.*$/m, `doi: ${doi}`)
      : before.replace(/\n(#[^\n]*\n)*$/, `\ndoi: ${doi}\n$&`.replace(/\n$/, ""));
    if (!/^doi:/m.test(after)) after = before.trimEnd() + `\ndoi: ${doi}\n`;
  } else {
    after = before.replace(/^doi:.*\n/m, "");
  }
  if (after !== before) {
    writeFileSync(CITATION, after);
    citationDoiState = doi ? `updated to ${doi}` : "removed (no DOI in document)";
  } else {
    citationDoiState = doi ? `already ${doi}` : "absent (no DOI in document)";
  }
}

console.log(`sync_whitepaper: OK
  source        docs/${sourceName} (${publishedBytes} bytes)
  published md  public/whitepaper.md  sha256 ${publishedSha}
  archive seal  ${archiveSha}  (unchanged; read from document)
  proof file    ${otsName}
  doi           ${doi ?? "null (reserved, not yet issued)"}
  CITATION.cff  ${citationDoiState}`);
