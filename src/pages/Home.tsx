import { Link } from "react-router-dom";
import { ArrowRight, FileText } from "lucide-react";
import Reveal from "../components/Reveal";
import { Caveat } from "../components/Bits";
import { heroes, meta } from "../data/data";
import { seal } from "../generated/whitepaper";

// Hero numbers are rendered STATICALLY, never animated. On a site whose
// credibility is the exactness of its figures, a count-up would briefly show a
// wrong intermediate value; that trade isn't worth it here.
const fmt = (v: number, d: number) =>
  v.toLocaleString("en-US", { minimumFractionDigits: d, maximumFractionDigits: d });

function HeroCard({
  to,
  num,
  label,
  sub,
  delay,
}: {
  to: string;
  num: React.ReactNode;
  label: string;
  sub: string;
  delay: number;
}) {
  return (
    <Reveal delay={delay}>
      <Link className="stat-card" to={to}>
        <span className="stat-num">{num}</span>
        <span className="stat-label">{label}</span>
        <span className="stat-sub">{sub}</span>
        <span className="stat-link">
          See the evidence <ArrowRight size={14} aria-hidden />
        </span>
      </Link>
    </Reveal>
  );
}

export default function Home() {
  const acc = heroes.accuracy;
  const band = heroes.pagesFreed.band;
  const honest = heroes.honestSaving;
  const fleet = heroes.fleetGain;

  return (
    <>
      <section className="hero">
        <div className="container">
          <Reveal>
            <p className="eyebrow">Quality-targeted, page-aligned KV-cache allocation</p>
            <h1>The KV cache, tamed.</h1>
            <p className="lede">
              Quality-targeted, page-aligned memory allocation for LLM inference.
              Every request gets exactly the precision its content demands, and the
              memory it frees is memory that actually comes back.
            </p>
            <span className="hero-band">
              <span className="dot" aria-hidden />
              Research-scale results · accounting simulator · mechanism proprietary
            </span>
          </Reveal>

          <div className="hero-grid">
            <HeroCard
              to="/two-regimes"
              delay={0}
              num={<span className="mono">{fmt(acc.value, 2)}</span>}
              label="accuracy at 25% memory"
              sub={`CI95 [${acc.ci.lo.toFixed(2)} – ${acc.ci.hi.toFixed(2)}]. Uniform quantization has no solution at all here`}
            />
            <HeroCard
              to="/real-memory"
              delay={60}
              num={<span className="mono">{fmt(0, 3)}</span>}
              label="pages freed by scattered eviction"
              sub={`at every memory ceiling from ${band.highest.toFixed(2)} down to ${band.lowest.toFixed(2)}, the whole operational band. It only returns pages at eviction rates nobody runs at`}
            />
            <HeroCard
              to="/real-memory"
              delay={120}
              num={<span className="mono">{fmt(Math.abs(honest.stat) * 100, 1)} pts</span>}
              label="less memory than primal, matched quality"
              sub={`CI95 [${(Math.abs(honest.hi) * 100).toFixed(1)} – ${(Math.abs(honest.lo) * 100).toFixed(1)}] pts, honest page-aligned count`}
            />
            <HeroCard
              to="/fleet"
              delay={180}
              num={<span className="mono">+{fmt(fleet.relPct, 1)}%</span>}
              label="requests served per GiB"
              sub={`vs fixed budget; +${fleet.diffCi.stat.toFixed(1)} req/GiB CI95 [${fleet.diffCi.lo.toFixed(1)} – ${fleet.diffCi.hi.toFixed(1)}]`}
            />
          </div>

          <Reveal delay={220}>
            <p className="hero-paper">
              <FileText size={15} aria-hidden />
              <Link to="/whitepaper">Read the white paper</Link>
              {seal.doi && (
                <>
                  <span className="sep" aria-hidden>·</span>
                  <a
                    className="mono"
                    href={`https://doi.org/${seal.doi}`}
                    rel="noopener noreferrer"
                  >
                    DOI: {seal.doi}
                  </a>
                </>
              )}
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <Reveal>
            <p className="eyebrow">The idea</p>
            <h2>A price for memory, not a quota</h2>
            <div className="stack" style={{ maxWidth: "72ch" }}>
              <p>
                Most KV-cache compression fixes a budget and hopes quality survives.
                KIVU inverts that. You name a quality target, and a{" "}
                <strong>proprietary closed-loop controller</strong> spends exactly the
                memory each request's content requires, nothing past that. A dense
                passage keeps its precision. A redundant one gives its memory back.
              </p>
              <p>
                Two ideas make the savings <em>real</em> rather than notional. Memory is
                counted <strong>page-aligned</strong>: a page goes back to the allocator
                only once every one of its blocks is evicted, so "apparent" savings that
                leave survivors scattered around count for nothing. And across a{" "}
                <strong>fleet</strong> of requests, a single shared memory price
                produces an efficient, fair allocation with no priority heuristics.
              </p>
            </div>
          </Reveal>
          <Reveal delay={80}>
            <Caveat title="What this is, and isn't">
              <p>
                Every number here comes from an <strong>accounting simulator</strong> of
                memory scheduling on a {meta.model} model, {meta.hardware}. Not a real
                inference engine. There is no GPU allocation and no vLLM/SGLang
                integration. The quality target is statistical, and the site reports
                where it was missed. Validating all of it on a production engine is
                exactly the partnership we're after.
              </p>
            </Caveat>
          </Reveal>
        </div>
      </section>
    </>
  );
}
