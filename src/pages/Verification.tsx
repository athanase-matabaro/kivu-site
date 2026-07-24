import { useState } from "react";
import { FileCheck2, Clock, BookMarked, Mail, FileText, Download, Copy, Check } from "lucide-react";
import { Link } from "react-router-dom";
import Reveal from "../components/Reveal";
import { Caveat } from "../components/Bits";
import { seal, whitepaperMeta } from "../generated/whitepaper";

// Every value below is extracted from the white paper at build time. Nothing is
// typed here, so the page cannot drift from the document it points at, and a
// value the document does not carry renders as a marked placeholder instead of
// as a plausible-looking invention.
function CopyField({ value, label }: { value: string; label: string }) {
  const [done, setDone] = useState(false);
  return (
    <div className="hash-row">
      <code className="hash-value" aria-label={label}>
        {value}
      </code>
      <button
        type="button"
        className="copy-btn"
        onClick={() => {
          navigator.clipboard?.writeText(value).then(
            () => {
              setDone(true);
              window.setTimeout(() => setDone(false), 1800);
            },
            () => undefined,
          );
        }}
      >
        {done ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
        {done ? "Copied" : "Copy"}
      </button>
    </div>
  );
}

function Field({ icon, label, children }: { icon: React.ReactNode; label: string; children: React.ReactNode }) {
  return (
    <div className="placeholder-field">
      <span className="key" style={{ display: "inline-flex", alignItems: "center", gap: ".5rem" }}>
        {icon}
        {label}
      </span>
      <span className="val">{children}</span>
    </div>
  );
}

export default function Verification() {
  const base = import.meta.env.BASE_URL;
  return (
    <>
      <section className="page-head">
        <div className="container">
          <Reveal>
            <p className="eyebrow">Trust, but verify</p>
            <h1>Verification &amp; Contact</h1>
            <p className="lede">
              The evidence corpus is sealed by SHA-256 and timestamped through
              OpenTimestamps, anchored in Bitcoin. The hash and the proof are
              published below so any claim on this site can be pinned to a
              record that predates it.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="grid-2">
            <Reveal>
              <div className="card">
                <p className="eyebrow">Cryptographic verification</p>
                <div className="stack">
                  <Field icon={<FileCheck2 size={16} aria-hidden />} label="Archive SHA-256">
                    {seal.sha256 ? (
                      <CopyField value={seal.sha256} label="Archive SHA-256" />
                    ) : (
                      <span className="pending-value">[SHA-256 to be inserted]</span>
                    )}
                  </Field>

                  <Field icon={<Clock size={16} aria-hidden />} label="Timestamp proof">
                    {whitepaperMeta.proofFile ? (
                      <a className="btn-secondary" href={`${base}${whitepaperMeta.proofFile}`} download>
                        <Download size={14} aria-hidden />
                        {whitepaperMeta.proofFile}
                      </a>
                    ) : (
                      <span className="pending-value">[OpenTimestamps proof to be inserted]</span>
                    )}
                  </Field>

                  <Field icon={<BookMarked size={16} aria-hidden />} label="Archive DOI">
                    {seal.doi && (
                      <>
                        <CopyField value={seal.doi} label="Archive DOI" />
                        <a
                          className="mono doi-link"
                          href={`https://doi.org/${seal.doi}`}
                          rel="noopener noreferrer"
                        >
                          DOI: {seal.doi}
                        </a>
                      </>
                    )}
                  </Field>

                  <Field icon={<Mail size={16} aria-hidden />} label="Contact">
                    {seal.email ? (
                      <a href={`mailto:${seal.email}`} className="mono">
                        {seal.email}
                      </a>
                    ) : (
                      <span className="pending-value">[email to be inserted]</span>
                    )}
                  </Field>
                </div>
              </div>
            </Reveal>

            <Reveal delay={60}>
              <div className="card stack">
                <p className="eyebrow">How to verify</p>
                <ol className="list-clean" style={{ paddingLeft: "1.1rem", lineHeight: 1.7 }}>
                  <li>
                    The archive itself is <strong>not public</strong>. It is released
                    under a mutual agreement, for audit or due diligence.
                  </li>
                  <li>
                    On receiving it, compute its SHA-256 and compare, character for
                    character, against the hash published here.
                  </li>
                  <li>
                    Then verify the <code>.ots</code> file with an OpenTimestamps
                    client. It proves the hash existed at the stated date, which is
                    what makes the results impossible to backdate.
                  </li>
                </ol>
                <p className="source-line mono">
                  The mechanism is not needed to check the falsifiable content of
                  these claims.
                </p>
              </div>
            </Reveal>
          </div>

          <Reveal delay={40}>
            <div className="card" style={{ marginTop: "1.5rem" }}>
              <p className="eyebrow">White paper</p>
              <div className="download-row">
                <span className="download-meta">
                  <FileText size={18} aria-hidden />
                  <span>
                    <strong>{seal.title}</strong>
                    <br />
                    <span className="source-line mono">
                      {seal.author}
                      {seal.version ? ` · ${seal.version}` : ""} · measured results, mechanism withheld
                    </span>
                  </span>
                </span>
                <span className="wp-actions" style={{ marginTop: 0 }}>
                  <Link className="btn-primary" to="/whitepaper">
                    Read online
                  </Link>
                  <a className="btn-secondary" href={`${base}whitepaper.md`} download>
                    <Download size={14} aria-hidden />
                    Markdown
                  </a>
                </span>
              </div>
            </div>
          </Reveal>

          <Reveal delay={40}>
            <Caveat title="Intellectual property">
              <p>
                KIVU exposes <strong>results</strong>, never the mechanism. The online
                distortion estimator, the allocation solver, and the closed-loop
                controller are <strong>proprietary</strong>. No license is granted, and
                patent protection may be pursued. Nothing on this site is a license or a
                disclosure of the method.
              </p>
            </Caveat>
          </Reveal>
        </div>
      </section>
    </>
  );
}
