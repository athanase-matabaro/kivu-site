import { Check, X } from "lucide-react";
import Reveal from "../components/Reveal";
import { Caveat, CIChip, Pill } from "../components/Bits";
import { methodology as m, meta, fleet, honestRecount as hr, selfCost, twoRegimes as tr } from "../data/data";

function Criterion({ met, children }: { met: boolean; children: React.ReactNode }) {
  return (
    <li style={{ listStyle: "none", display: "flex", gap: ".6rem", alignItems: "flex-start" }}>
      <span
        aria-hidden
        style={{
          marginTop: 2,
          color: met ? "var(--good)" : "var(--bad)",
          flexShrink: 0,
        }}
      >
        {met ? <Check size={18} /> : <X size={18} />}
      </span>
      <span>{children}</span>
    </li>
  );
}

export default function Methodology() {
  const fleetViol = fleet.perPolicy.ours.viol;
  return (
    <>
      <section className="page-head">
        <div className="container">
          <Reveal>
            <p className="eyebrow">How the numbers were made</p>
            <h1>Methodology &amp; Limitations</h1>
            <p className="lede">
              This page decides whether to trust the rest. Nothing is left out,
              including the two pre-registered criteria we did <em>not</em> meet.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="grid-2">
            <Reveal>
              <div className="card">
                <p className="eyebrow">Protocol</p>
                <ul className="list-clean">
                  <li>Model: {meta.model}, {meta.hardware}.</li>
                  <li>Distortion measured as KL divergence in float64 (float32 produced numerical noise; discarded).</li>
                  <li>All confidence intervals are bootstrap ({tr.n.boot} resamples, fixed seed), paired where the comparison is paired.</li>
                  <li>Memory counted <strong>page-aligned</strong> (honest): a page frees only when all its blocks are evicted.</li>
                  <li>Fleet numbers come from an accounting simulator: memory bookkeeping, not GPU allocation.</li>
                  <li>Every campaign is resumable and seed-fixed.</li>
                </ul>
              </div>
            </Reveal>

            <Reveal delay={60}>
              <div className="card">
                <p className="eyebrow">Pre-registered criteria</p>
                <ul style={{ padding: 0, margin: 0, display: "grid", gap: ".7rem" }}>
                  <Criterion met>
                    Memory saving vs primal at matched quality is significant:{" "}
                    <CIChip
                      stat={Math.abs(hr.honestPaged.stat) * 100}
                      lo={Math.abs(hr.honestPaged.hi) * 100}
                      hi={Math.abs(hr.honestPaged.lo) * 100}
                      decimals={1}
                      suffix=" pts"
                    />{" "}
                    (n={hr.n}), honest page-aligned count. An earlier internal figure
                    from the optimistic accounting is <strong>superseded</strong> by this
                    recount and is not reported as a result.
                  </Criterion>
                  <Criterion met>
                    Task score matched (dual − primal CI contains 0): {String(m.qualityMatched)}.{" "}
                    <em>
                      No difference was detected. That is not the same as showing the two
                      are equivalent, and we ran no equivalence test (TOST) to claim it.
                    </em>
                  </Criterion>
                  <Criterion met={false}>
                    <strong>Not met:</strong> quality-violation rate{" "}
                    <span className="mono">{(m.violationRate * 100).toFixed(1)}%</span> against a{" "}
                    <span className="mono">{(m.qualityTarget * 100).toFixed(0)}%</span> target. The ε
                    calibration under-covers.
                  </Criterion>
                  <Criterion met={false}>
                    <strong>Not met:</strong> the method's own decode-time cost spans{" "}
                    <span className="mono">{selfCost.minPct.toFixed(1)}%</span> to{" "}
                    <span className="mono">{selfCost.maxPct.toFixed(1)}%</span> across{" "}
                    {selfCost.nConfigs} measured configurations, median{" "}
                    <span className="mono">{selfCost.medianPct.toFixed(1)}%</span>, against a{" "}
                    <span className="mono">{(m.qualityTarget * 100).toFixed(0)}%</span> target. Only{" "}
                    {selfCost.nUnder10} of {selfCost.nConfigs} land under{" "}
                    <span className="mono">10%</span>, and none meets the target.
                  </Criterion>
                </ul>
                <p className="source-line mono">reported as-is, cheapest and worst configurations alike</p>
              </div>
            </Reveal>
          </div>

          <Reveal delay={40}>
            <Caveat title="Every limitation we know of">
              <ul className="list-clean" style={{ marginTop: ".3rem" }}>
                <li>
                  <strong>Accounting simulator, not an engine.</strong> {meta.limitation}
                </li>
                <li>
                  <strong>Scale.</strong> A single one-billion-parameter model on CPU.
                  Behavior at production scale and on GPU is unmeasured.
                </li>
                <li>
                  <strong>Small n.</strong> Cells run tens of examples, not thousands;
                  intervals are correspondingly wide, and the No-Snowball result is a
                  non-refutation, not a proof of exact additivity.
                </li>
                <li>
                  <strong>Statistical guarantee.</strong> The quality target is an
                  average-case ε calibration; it does not bound worst-case per-request
                  degradation, and its violation rate exceeded the pre-registered target
                  in both the single-request campaign ({(m.violationRate * 100).toFixed(1)}%)
                  and the fleet campaign ({(fleetViol * 100).toFixed(1)}%), against a{" "}
                  {(m.qualityTarget * 100).toFixed(0)}% target.
                </li>
                <li>
                  <strong>No difference is not equivalence.</strong> Where a criterion
                  reads "matched", it means a confidence interval on the difference
                  contains zero at these sample sizes. The intervals are wide enough to
                  hide a real effect, and we ran no equivalence test (TOST). Read those
                  criteria as "not refuted", never as "shown to be the same".
                </li>
                <li>
                  <strong>Deployment constraint.</strong> The estimator consumes
                  attention statistics that fused attention kernels do not expose. On a
                  stack built around fused kernels, obtaining them costs either a kernel
                  change or a measurable slowdown. This is unaddressed here and is a real
                  obstacle to production integration.
                </li>
                <li>
                  <strong>Where we are not needed.</strong> At a 50% memory budget,
                  uniform quantization matches us on retrieval. The case for this work is
                  aggressive budgets, not every budget.
                </li>
                <li>
                  <strong>Part of the gain is the baseline.</strong> Against scattered
                  eviction, much of our advantage comes from that baseline collapsing
                  under honest page-aligned counting rather than from our solver. The
                  comparison against a fixed budget, where both sides use the same honest
                  accounting, is the conservative one.
                </li>
                <li>
                  <strong>Contexts.</strong> Short prompts; long-context and streaming
                  decode accumulation are only partially probed.
                </li>
                <li>
                  <strong>Mechanism withheld.</strong> The estimator, controller, and
                  page-decision logic are proprietary and not described here. Results
                  reproduce under agreement; the method itself stays undisclosed.
                </li>
              </ul>
            </Caveat>
          </Reveal>

          <Reveal delay={40}>
            <p style={{ marginTop: "1.5rem" }}>
              <Pill tone="neutral">honesty over headline</Pill> &nbsp; Everything above
              comes from the same JSON summaries this site renders. The two missed
              targets get the same weight as the successes, and a build-time guard fails
              if any figure on this site cannot be traced back to its source field.
            </p>
          </Reveal>
        </div>
      </section>
    </>
  );
}
