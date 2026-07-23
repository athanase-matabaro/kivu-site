import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  LabelList,
} from "recharts";
import Reveal from "../components/Reveal";
import ChartFrame from "../components/ChartFrame";
import { Caveat, CIChip, Pill } from "../components/Bits";
import { useChartTheme } from "../components/useChartTheme";
import { fleet, rpgRelPct, methodology as m } from "../data/data";

// A gauge showing the measured quality-violation rate, in percent.
function Gauge({ label, value, max, color, note }: { label: string; value: number; max: number; color: string; note: string }) {
  const pctW = Math.min(100, (value / max) * 100);
  return (
    <div className="gauge">
      <div className="gauge-row">
        <span style={{ fontWeight: 600 }}>{label}</span>
        <span className="mono" style={{ color }}>
          {value.toFixed(1)}% violation
        </span>
      </div>
      <div className="gauge-track">
        <div className="gauge-fill" style={{ width: `${pctW}%`, background: color }} />
      </div>
      <p className="source-line mono" style={{ marginTop: ".3rem" }}>
        {note}
      </p>
    </div>
  );
}

export default function Fleet() {
  const t = useChartTheme();
  const p = fleet.perPolicy;

  const rpg = [
    { name: "KIVU (ours)", value: p.ours.rpg, color: t.ours },
    { name: "Fixed budget B/N", value: p.fixed.rpg, color: t.baseline1 },
    { name: "H2O fleet", value: p.h2o.rpg, color: t.baseline2 },
  ];

  return (
    <>
      <section className="page-head">
        <div className="container">
          <Reveal>
            <p className="eyebrow">Fleet allocation under a shared price</p>
            <h1>The Fleet</h1>
            <p className="lede">
              A server runs many requests at once. One shared memory price, with no
              quotas and no priority rules, serves more requests per gigabyte and
              lets the tolerant requests yield first.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container stack">
          <Reveal>
            <ChartFrame
              title="Requests served per GiB of memory held"
              height={300}
              summary={`KIVU serves ${p.ours.rpg.toFixed(0)} requests per GiB, versus ${p.fixed.rpg.toFixed(0)} for a fixed per-request budget and ${p.h2o.rpg.toFixed(0)} for scattered H2O.`}
              source={<>fleet campaign · {fleet.nCommon} paired cells · page-aligned honest count</>}
              explain={
                <>
                  The decisive number for an operator: how many requests you can serve
                  with a fixed pool of memory. A fixed per-request quota wastes memory on
                  requests that don't need it. The shared price hands that memory to the
                  ones that do, and no coordinator is involved.
                </>
              }
            >
              <BarChart data={rpg} margin={{ top: 20, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={t.grid} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: t.muted, fontSize: 12 }} stroke={t.grid} />
                <YAxis tick={{ fill: t.muted, fontSize: 12 }} stroke={t.grid} />
                <Tooltip
                  contentStyle={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: 10, color: t.text }}
                  formatter={(v: number) => [v.toFixed(1) + " req/GiB", "served"]}
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                  {rpg.map((d, i) => (
                    <Cell key={i} fill={d.color} />
                  ))}
                  <LabelList dataKey="value" position="top" formatter={(v: number) => v.toFixed(0)} style={{ fill: t.text, fontSize: 12, fontWeight: 600 }} />
                </Bar>
              </BarChart>
            </ChartFrame>
          </Reveal>

          <div className="grid-2">
            <Reveal delay={40}>
              <div className="card">
                <p className="eyebrow">The headline gain</p>
                <p className="big-figure">+{rpgRelPct.toFixed(1)}%</p>
                <p>
                  more requests per GiB than a fixed budget, an absolute{" "}
                  <CIChip stat={fleet.rpgDiffVsFixed.stat} lo={fleet.rpgDiffVsFixed.lo} hi={fleet.rpgDiffVsFixed.hi} decimals={1} suffix=" req/GiB" />
                  . Both policies serve every request. KIVU just holds less memory doing
                  it.
                </p>
              </div>
            </Reveal>
            <Reveal delay={80}>
              <div className="card">
                <p className="eyebrow">Economic fairness (emergent)</p>
                <p className="big-figure">+{fleet.equity.stat.toFixed(2)}</p>
                <p className="source-line mono">
                  95% CI [{fleet.equity.lo.toFixed(2)} – {fleet.equity.hi.toFixed(2)}] · n={fleet.nEquity} saturated cells
                </p>
                <p>
                  Rank correlation between a request's <em>tolerance</em> and the quality
                  it gives up under saturation. Positive means the tolerant requests
                  yield first. Fairness with no priority heuristic, straight out of the
                  economics.
                </p>
              </div>
            </Reveal>
          </div>

          <Reveal delay={40}>
            <div className="card">
              <p className="eyebrow">Quality delivered under saturation</p>
              <p style={{ marginBottom: "1rem" }}>
                Serving more requests only counts if quality holds, and here the honest
                answer is that none of the three policies holds it. The pre-registered
                target was a {(m.qualityTarget * 100).toFixed(0)}% violation rate.
                Every policy measured in the fleet campaign misses it, KIVU included.
                What the shared price buys is the smallest miss, not a clean one:
              </p>
              <div className="grid-2">
                <div>
                  <Gauge label="KIVU (ours)" value={p.ours.viol * 100} max={60} color={t.ours} note={`${(m.qualityTarget * 100).toFixed(0)}% was the target`} />
                  <Gauge label="Fixed budget B/N" value={p.fixed.viol * 100} max={60} color={t.baseline1} note="fixed per-request quota" />
                </div>
                <div>
                  <Gauge label="H2O fleet" value={p.h2o.viol * 100} max={60} color={t.baseline2} note="scattered eviction" />
                </div>
              </div>
              <p className="source-line mono">
                fleet campaign · n={fleet.nCommon} paired cells · mean quality-violation rate per policy · pre-registered target {(m.qualityTarget * 100).toFixed(0)}%
              </p>
            </div>
          </Reveal>

          <Reveal delay={40}>
            <Caveat title="Where the gain comes from">
              <p>
                Against the fixed budget the advantage is pure heterogeneity, with the
                same honest page-aligned accounting on both sides. Against H2O fleet,
                most of the gap is the baseline collapsing under honest counting (it
                defers requests it only <em>thought</em> it could serve). We report both
                comparisons instead of the flattering one.{" "}
                <Pill tone="ours">simulator, not engine</Pill>
              </p>
            </Caveat>
          </Reveal>

          <Reveal delay={40}>
            <figure>
              <img
                className="fig"
                src={`${import.meta.env.BASE_URL}data/figs/fleet_requests_per_memory.png`}
                alt="Grouped bar chart from the fleet campaign showing requests served per GiB for KIVU, fixed budget, and H2O fleet across compositions and fleet sizes."
                loading="lazy"
              />
              <figcaption className="source-line mono">
                Campaign figure · fleet campaign · n={fleet.nCommon} paired cells · requests per GiB by policy, composition and fleet size
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </section>
    </>
  );
}
