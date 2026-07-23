import { NavLink } from "react-router-dom";
import { seal } from "../generated/whitepaper";

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer-inner">
        <div>
          <p className="footer-brand">
            <span aria-hidden>▚</span> KIVU
          </p>
          <p className="footer-tag">
            Quality-targeted, page-aligned KV-cache allocation for LLM inference.
          </p>
          <p className="footer-note mono">
            Research-scale results · accounting simulator · mechanism proprietary
          </p>
        </div>
        <nav className="footer-links" aria-label="Footer">
          <NavLink to="/whitepaper">White paper</NavLink>
          <NavLink to="/methodology">Methodology &amp; Limitations</NavLink>
          <NavLink to="/verification">Verification &amp; Contact</NavLink>
          {seal.email && <a href={`mailto:${seal.email}`}>{seal.email}</a>}
          <span className="footer-doi mono">
            {seal.doi ? `DOI ${seal.doi}` : "DOI reserved, published shortly"}
          </span>
        </nav>
      </div>
      <div className="container footer-legal">
        <p className="mono">
          Mechanism proprietary · no license granted · patent protection may be
          pursued. Figures are simulation results, not real-engine measurements.
        </p>
      </div>
    </footer>
  );
}
