import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Download, FileText, List } from "lucide-react";
import Reveal from "../components/Reveal";
import { Caveat } from "../components/Bits";
import { whitepaperHtml, whitepaperToc, whitepaperMeta, seal } from "../generated/whitepaper";

// The document is rendered from docs/ at build time, never hand-copied. A build
// check fails if the published Markdown drifts from its source by a byte, which
// matters more than usual here: the site publishes the archive's SHA-256 right
// next to the text, and a silently edited copy would make that pairing a lie.
export default function Whitepaper() {
  const [active, setActive] = useState<string>("");
  const [params, setParams] = useSearchParams();

  // The app is on hash routing, so a bare `#section` anchor overwrites the
  // route hash and unmounts the page: the first version of this component did
  // exactly that, and every entry in the table of contents blanked the screen.
  // Section ids therefore travel as a search parameter, which survives the
  // router and keeps deep links working: /#/whitepaper?s=4-protocol
  const goTo = useCallback(
    (id: string) => (e: React.MouseEvent) => {
      e.preventDefault();
      setParams({ s: id }, { replace: true });
      document.getElementById(id)?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
    },
    [setParams],
  );

  // Honour a deep link on arrival, once the document has been laid out.
  const wanted = params.get("s");
  useEffect(() => {
    if (!wanted) return;
    const el = document.getElementById(wanted);
    if (el) window.requestAnimationFrame(() => el.scrollIntoView({ behavior: "auto", block: "start" }));
  }, [wanted]);

  // Highlight the section currently under the reader's eye. Purely a reading
  // aid, and the table of contents works without it.
  useEffect(() => {
    const heads = whitepaperToc
      .map((t) => document.getElementById(t.id))
      .filter((el): el is HTMLElement => el !== null);
    if (!heads.length || !("IntersectionObserver" in window)) return;
    const obs = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length) setActive(visible[0].target.id);
      },
      { rootMargin: "-80px 0px -70% 0px" },
    );
    heads.forEach((h) => obs.observe(h));
    return () => obs.disconnect();
  }, []);

  const base = import.meta.env.BASE_URL;

  return (
    <>
      <section className="page-head">
        <div className="container">
          <Reveal>
            <p className="eyebrow">{seal.version ?? "White paper"}</p>
            <h1>White paper</h1>
            <p className="lede">
              {seal.title}. Measured results, mechanism withheld. This is the
              document sealed by the archive hash published on the{" "}
              <a href={`${base}#/verification`}>Verification</a> page.
            </p>
            <div className="wp-actions">
              <a className="btn-primary" href={`${base}whitepaper.md`} download>
                <Download size={15} aria-hidden />
                Download Markdown
              </a>
              {whitepaperMeta.proofFile && (
                <a className="btn-secondary" href={`${base}${whitepaperMeta.proofFile}`} download>
                  <FileText size={15} aria-hidden />
                  Timestamp proof (.ots)
                </a>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container wp-layout">
          <nav className="wp-toc" aria-label="White paper contents">
            <p className="eyebrow">
              <List size={14} aria-hidden /> Contents
            </p>
            <ol>
              {whitepaperToc.map((t) => (
                <li key={t.id} className={`lvl-${t.level} ${active === t.id ? "active" : ""}`}>
                  <a href={`#/whitepaper?s=${t.id}`} onClick={goTo(t.id)}>
                    {t.text}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="wp-body" dangerouslySetInnerHTML={{ __html: whitepaperHtml }} />
        </div>

        <div className="container">
          <Reveal>
            <Caveat title="Reading this against the site">
              <p>
                The site and this document report the same campaigns. Where a
                figure appears in both, a build-time check compares them and fails
                if they disagree. Two differences are known and deliberate: the
                site quotes the memory-ceiling breakdown to the precision of its
                source data, and it reports the method's own decode-time cost
                across every configuration measured rather than the cheapest band
                alone. Both are noted where they appear.
              </p>
            </Caveat>
          </Reveal>
        </div>
      </section>
    </>
  );
}
