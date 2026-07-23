import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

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
      add("citation_doi", seal.doi);
      add("citation_pdf_url", null);
      add("DC.title", seal.title);
      add("DC.creator", seal.author);
      add("DC.date", year);
      add("DC.type", "Text");
      add("DC.format", "text/html");
      add("DC.language", "en");
      add("DC.identifier", seal.doi);
      add("DC.rights", "Results disclosed; mechanism proprietary, no license granted");
      if (!seal.doi) {
        tags.push("    <!-- DOI reserved, not yet issued. No citation_doi or DC.identifier");
        tags.push("         tag is emitted: harvesters would ingest a placeholder as real. -->");
      }
      return html.replace("</head>", tags.join("\n") + "\n  </head>");
    },
  };
}

// GitHub Pages serves a project site under /<repo>/. Set base via env at build
// time (BASE_PATH=/kivu/ for a project page; "/" for a user/root page or a
// custom domain). Defaults to relative so the built site also works when
// opened from any sub-path without configuration.
export default defineConfig({
  base: process.env.BASE_PATH ?? "./",
  plugins: [react(), citationMeta()],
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
