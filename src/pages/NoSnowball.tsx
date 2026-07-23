import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import Reveal from "../components/Reveal";
import ChartFrame from "../components/ChartFrame";
import { Caveat, Pill } from "../components/Bits";
import { useChartTheme } from "../components/useChartTheme";
import { noSnowball as ns } from "../data/data";

export default function NoSnowball() {
  const t = useChartTheme();

  // Half-widths of the decode confidence intervals, computed rather than
  // quoted: the caveat below claims the intervals are wide, so the claim has
  // to move with the data instead of being typed in once.
  const halfWidths = ns.cells.map((c) => (c.decodeCi[1] - c.decodeCi[0]) / 2);
  const ciSpread = { lo: Math.min(...halfWidths), hi: Math.max(...halfWidths) };

  // Explicit, evenly spaced tick marks. Letting the library thin labels on its
  // own produced an irregular sequence that reads as data rather than a scale.
  const tickStep = ns.protocol.tGen / 8;
  const tickMarks = Array.from({ length: 9 }, (_, i) => i * tickStep);

  // KL(t) mean curves, subsampled every 2 steps for a lighter line.
  const curveData = ns.curves.proseInt4.map((_, i) => ({
    t: i,
    proseInt4: ns.curves.proseInt4[i],
    proseEvict: ns.curves.proseEvict[i],
    chainInt4: ns.curves.chainInt4[i],
    chainEvict: ns.curves.chainEvict[i],
  })).filter((_, i) => i % 2 === 0);

  return (
    <>
      <section className="page-head">
        <div className="container">
          <Reveal>
            <p className="eyebrow">Temporal accumulation in decoding</p>
            <h1>No Snowball</h1>
            <p className="lede">
              Does quantization error snowball along a generated chain of reasoning?
              We measured the scaling exponent directly. It doesn't. Perturbations
              dilute rather than amplify.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container stack">
          <Reveal>
            <ChartFrame
              title="Divergence KL(t) along the generated trajectory"
              height={340}
              summary="The per-step divergence between the reference and the compressed run does not grow along the trajectory. It falls for prose and stays flat with local spikes for reasoning chains."
              source={<>scaling campaign · teacher-forced KL, float64 · k=64 compressed blocks · n={ns.curves.nConfigs} runs per curve · {ns.protocol.tGen} decoding steps</>}
              explain={
                <>
                  Each line tracks how far the compressed model's next-token distribution
                  drifts from the reference, step by step through a {ns.protocol.tGen}-token generation.
                  If errors snowballed, the lines would climb. Instead they fall (prose)
                  or stay flat with occasional spikes at decision points (reasoning).
                  Fresh context dilutes the perturbation faster than it accumulates.
                </>
              }
            >
              <LineChart data={curveData} margin={{ top: 16, right: 20, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={t.grid} />
                <XAxis dataKey="t" type="number" domain={[0, ns.protocol.tGen]} ticks={tickMarks} allowDecimals={false} tick={{ fill: t.muted, fontSize: 12 }} stroke={t.grid} label={{ value: "decoding step t", position: "insideBottom", offset: -2, fill: t.muted, fontSize: 12 }} />
                <YAxis scale="log" domain={["auto", "auto"]} tick={{ fill: t.muted, fontSize: 11 }} stroke={t.grid} tickFormatter={(v: number) => v.toExponential(0)} width={54} />
                <Tooltip
                  contentStyle={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: 10, color: t.text, fontSize: 12 }}
                  formatter={(v: number, n: string) => [v.toExponential(2), n]}
                  labelFormatter={(l) => `step ${l}`}
                />
                <Legend wrapperStyle={{ fontSize: 11, lineHeight: "1.5rem", paddingTop: 4 }} />
                <Line type="monotone" dataKey="proseInt4" name="prose · INT4" stroke={t.ours} dot={false} strokeWidth={1.8} isAnimationActive={false} />
                <Line type="monotone" dataKey="proseEvict" name="prose · evict" stroke={t.baseline2} dot={false} strokeWidth={1.8} isAnimationActive={false} />
                <Line type="monotone" dataKey="chainInt4" name="chain · INT4" stroke={t.warn} dot={false} strokeWidth={1.8} strokeDasharray="5 3" isAnimationActive={false} />
                <Line type="monotone" dataKey="chainEvict" name="chain · evict" stroke={t.bad} dot={false} strokeWidth={1.8} strokeDasharray="5 3" isAnimationActive={false} />
              </LineChart>
            </ChartFrame>
          </Reveal>

          <Reveal delay={60}>
            <div className="card">
              <p className="eyebrow">Scaling exponent α by content and level</p>
              <p style={{ marginBottom: "1rem" }}>
                If damage accumulated super-linearly, the exponent α of divergence vs
                number of compressed blocks would exceed 1 with a confidence interval
                that excludes 1. It never does. Decoding tracks the prefix-regime
                exponent, and every paired difference contains zero.
              </p>
              <div className="chart-scroll">
                <table className="vtable">
                  <thead>
                    <tr>
                      <th>Cell</th>
                      <th>α decode [95% CI]</th>
                      <th>α prefix [95% CI]</th>
                      <th>diff [95% CI]</th>
                      <th>Excludes 1?</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ns.cells.map((c) => (
                      <tr key={c.key}>
                        <td>
                          {c.content} · {c.level}
                        </td>
                        <td className="mono">
                          {c.alphaDecode.toFixed(2)} [{c.decodeCi[0].toFixed(2)} – {c.decodeCi[1].toFixed(2)}]
                        </td>
                        <td className="mono">
                          {c.alphaPrefix.toFixed(2)} [{c.prefixCi[0].toFixed(2)} – {c.prefixCi[1].toFixed(2)}]
                        </td>
                        <td className="mono">
                          {c.diff >= 0 ? "+" : ""}
                          {c.diff.toFixed(2)} [{c.diffCi[0].toFixed(2)} – {c.diffCi[1].toFixed(2)}]
                        </td>
                        <td>
                          <Pill tone={c.excludesOne ? "bad" : "good"}>{c.excludesOne ? "yes" : "no"}</Pill>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="source-line mono">
                scaling campaign · log D = log c + α·log k · n={ns.protocol.nRows} rows, {ns.protocol.nReplicates} replicates per cell · paired on identical block draws
              </p>
            </div>
          </Reveal>

          <Reveal delay={40}>
            <Caveat title="What this shows, and what it doesn't">
              <p>
                Perturbations <strong>dilute, they don't amplify</strong>. Damage in long
                generation comes from discrete token <em>flips</em> at low-margin decision
                points, a policy problem we can work on rather than a physics fatality.
                The confidence intervals here are wide, though (±{ciSpread.lo.toFixed(2)} to ±{ciSpread.hi.toFixed(2)} on α). Read the
                result as a <strong>non-refutation</strong> of additivity at the power
                this protocol had, not as proof that α is exactly 1. Both outcomes were
                pre-registered as results. <Pill tone="good">no phase-5 snowball term needed</Pill>
              </p>
            </Caveat>
          </Reveal>

          <div className="grid-2">
            <Reveal delay={40}>
              <figure>
                <img
                  className="fig"
                  src={`${import.meta.env.BASE_URL}data/figs/scaling_loglog.png`}
                  alt="Log-log scaling plot from the scaling campaign showing divergence D versus number of compressed blocks k, for decoding versus matched prefix, by level and content type; slopes cluster around 1."
                  loading="lazy"
                />
                <figcaption className="source-line mono">scaling campaign · D(k) log-log, decode vs prefix · n={ns.protocol.nRows} rows</figcaption>
              </figure>
            </Reveal>
            <Reveal delay={80}>
              <figure>
                <img
                  className="fig"
                  src={`${import.meta.env.BASE_URL}data/figs/divergence_kl_t.png`}
                  alt="Per-step KL(t) curves from the scaling campaign across k values, showing decreasing or flat trajectories rather than growth."
                  loading="lazy"
                />
                <figcaption className="source-line mono">scaling campaign · KL(t) by k · n={ns.protocol.nRows} rows · the signature of (no) accumulation</figcaption>
              </figure>
            </Reveal>
          </div>
        </div>
      </section>
    </>
  );
}
