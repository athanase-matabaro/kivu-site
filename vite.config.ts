import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { SITE_URL } from "./src/site";

// Substitute %SITE_URL% in index.html from the single definition in
// src/site.ts. Runs at transform time, so dist/index.html ships absolute URLs
// as static markup: social crawlers neither resolve relative URLs nor execute
// JavaScript, and this is what makes the share preview work.
function siteUrl(): Plugin {
  return {
    name: "kivu-site-url",
    transformIndexHtml(html) {
      return html.replaceAll("%SITE_URL%", SITE_URL.replace(/\/$/, ""));
    },
  };
}

// Citation metadata is injected here rather than typed into index.html, so it
// cannot drift from the white paper. Google Scholar reads citation_*, and
// Dublin Core is what most repository harvesters index. A missing DOI emits no
// tag at all: an empty or placeholder DOI tag would be worse than none, since
// harvesters would ingest it.
function citationMeta(): Plugin {
  return {
    name: "kivu-citation-meta",
    transformIndexHtml(html) {
      const gen = resolve(__dirname, "src/generated/whitepaper.ts");
      if (!existsSync(gen)) return html;
      const src = readFileSync(gen, "utf8");
      const m = src.match(/export const seal = (\{[\s\S]*?\}) as/);
      if (!m) return html;
      const seal = JSON.parse(m[1]);
      const year = (seal.version?.match(/\b(20\d{2})\b/) ?? [])[1] ?? null;
      const tags: string[] = [];
      const add = (name: string, content: string | null, attr = "name") => {
        if (content) tags.push(`    <meta ${attr}="${name}" content="${content.replace(/"/g, "&quot;")}" />`);
      };
      add("citation_title", seal.title);
      add("citation_author", seal.author);
      add("citation_publication_date", year);
      add("citation_technical_report_institution", "Independent Researcher");
      // citation_doi is NOT added here: index.html already carries the tag as an
      // empty placeholder. Emitting it again would produce two citation_doi tags
      // once a DOI exists. It is filled by substitution below instead.
      add("citation_pdf_url", null);
      add("DC.title", seal.title);
      add("DC.creator", seal.author);
      add("DC.date", year);
      add("DC.type", "Text");
      add("DC.format", "text/html");
      add("DC.language", "en");
      // DC.identifier carries the resolvable form, which is what harvesters
      // dereference; citation_doi carries the bare DOI, per Google Scholar.
      add("DC.identifier", seal.doi ? `https://doi.org/${seal.doi}` : null);
      add("DC.rights", "Results disclosed; mechanism proprietary, no license granted");
      if (!seal.doi) {
        tags.push("    <!-- DOI reserved, not yet issued. DC.identifier is omitted, and the");
        tags.push("         citation_doi tag in index.html stays empty until Zenodo issues one. -->");
      }
      let out = html.replace("</head>", tags.join("\n") + "\n  </head>");
      // Fill the empty citation_doi placeholder from index.html once the white
      // paper carries a DOI. Substitution, never a second tag.
      if (seal.doi) {
        out = out.replace(
          /(<meta\s+name="citation_doi"\s+content=")("\s*\/>)/,
          `$1${String(seal.doi).replace(/"/g, "&quot;")}$2`,
        );
      }
      return out;
    },
  };
}

// GitHub Pages serves a project site under /<repo>/. Set base via env at build
// time (BASE_PATH=/kivu/ for a project page; "/" for a user/root page or a
// custom domain). Defaults to relative so the built site also works when
// opened from any sub-path without configuration.
export default defineConfig({
  base: process.env.BASE_PATH ?? "./",
  plugins: [react(), citationMeta(), siteUrl()],
  build: {
    outDir: "dist",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        // Split the charting library into its own chunk so the initial route
        // isn't blocked on it; keep React in a stable vendor chunk.
        manualChunks: {
          recharts: ["recharts"],
          react: ["react", "react-dom", "react-router-dom"],
        },
      },
    },
  },
});
