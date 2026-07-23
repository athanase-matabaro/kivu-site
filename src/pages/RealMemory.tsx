import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  Cell,
  LabelList,
} from "recharts";
import { Utensils } from "lucide-react";
import Reveal from "../components/Reveal";
import ChartFrame from "../components/ChartFrame";
import { Caveat, CIChip, Pill } from "../components/Bits";
import { useChartTheme } from "../components/useChartTheme";
import { realMemory as rm, honestRecount as hr, pagesByCeiling, operationalBand } from "../data/data";

function pct(x: number) {
  return (x * 100).toFixed(1) + "%";
}

// A restaurant of tables: a table (page) is freed only when every seat (block)
// is empty. Scattered eviction leaves one diner at every table.
function TableMetaphor({ freed, occupied, label }: { freed: number; occupied: number; label: string }) {
  const total = freed + occupied;
  return (
    <div>
      <p style={{ fontWeight: 600, marginBottom: ".4rem" }}>{label}</p>
      <div className="tables-diagram" aria-hidden>
        {Array.from({ length: total }).map((_, i) => {
          const isFreed = i < freed;
          return (
            <div key={i} className={`tbl ${isFreed ? "freed" : "occupied"}`}>
              {!isFreed && <Utensils size={16} />}
            </div>
          );
        })}
      </div>
      <p className="source-line mono" style={{ marginTop: ".5rem" }}>
        {freed} of {total} tables actually free
      </p>
    </div>
  );
}

export default function RealMemory() {
  const t = useChartTheme();

  const ceilingData = pagesByCeiling.map((r) => ({
    ceiling: r.ceiling.toFixed(2),
    ours: r.oursFreed,
    h2o: r.h2oFreed,
  }));

  // The cascade: what "savings vs primal" becomes as the accounting gets honest.
  const cascade = [
    { name: "Optimistic count", value: Math.abs(hr.optimisticFree.stat), color: t.baseline2 },
    { name: "Honest, free solver", value: Math.abs(hr.honestFree.stat), color: t.warn },
    { name: "Honest, page-aligned", value: Math.abs(hr.honestPaged.stat), color: t.ours },
  ];

  return (
    <>
      <section className="page-head">
        <div className="container">
          <Reveal>
            <p className="eyebrow">Honest memory accounting</p>
            <h1>Real Memory vs Paper Memory</h1>
            <p className="lede">
              Evicting a token only frees memory if it frees a whole page. Count it
              honestly and most "savings" evaporate. What survives is the eviction
              that was page-aligned to begin with.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="two-col-cmp">
            <Reveal>
              <div className="card">
                <p className="eyebrow">Apparent savings</p>
                <p className="big-figure">{pct(rm.evictedMatched)}</p>
                <p>
                  of blocks evicted, the number every method reports. At matched
                  eviction, KIVU and scattered H2O evict the <em>same</em> fraction.
                </p>
              </div>
            </Reveal>
            <Reveal delay={60}>
              <div className="card">
                <p className="eyebrow">Pages actually freed</p>
                <p className="big-figure">
                  {rm.oursPagesFreed.toFixed(3)} <span style={{ color: "var(--text-muted)", fontSize: "1.4rem" }}>vs</span>{" "}
                  <span style={{ color: "var(--series-baseline2)" }}>{rm.h2oPagesFreed.toFixed(3)}</span>
                </p>
                <p>
                  KIVU's eviction is page-aligned, so evicted blocks turn into returned
                  pages. An <strong>exact conversion</strong>. Scattered eviction leaves
                  survivors everywhere and frees almost nothing on average, and nothing
                  at all across the band that matters.
                </p>
              </div>
            </Reveal>
          </div>

          <Reveal delay={80}>
            <div style={{ marginTop: "1.5rem" }}>
              <ChartFrame
                title="Pages freed at each memory ceiling"
                height={320}
                summary={`Scattered eviction frees no page at any memory ceiling from ${operationalBand.highest.toFixed(2)} down to ${operationalBand.lowest.toFixed(2)}. It only begins returning pages below that, at eviction rates no operator would run at. KIVU returns pages at every ceiling.`}
                source={
                  <>
                    page-aligned accounting · {rm.nRows} measurements over {rm.nExamples} examples ·
                    matched eviction fraction at each ceiling
                  </>
                }
                explain={
                  <>
                    The memory ceiling is how much of the full cache a request is allowed
                    to hold. Across the whole operating band, scattered eviction returns
                    a flat zero: it evicts blocks, but never all the blocks of any one
                    page. It starts freeing pages only once eviction is so aggressive
                    that quality has already gone.
                  </>
                }
              >
                <BarChart data={ceilingData} margin={{ top: 20, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={t.grid} vertical={false} />
                  <XAxis dataKey="ceiling" tick={{ fill: t.muted, fontSize: 12 }} stroke={t.grid}
                         label={{ value: "memory ceiling", position: "insideBottom", offset: -2, fill: t.muted, fontSize: 12 }} />
                  <YAxis tick={{ fill: t.muted, fontSize: 12 }} stroke={t.grid} tickFormatter={pct} />
                  <Tooltip
                    contentStyle={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: 10, color: t.text }}
                    formatter={(v: number) => [v.toFixed(3), "pages freed"]}
                  />
                  <Legend wrapperStyle={{ fontSize: 13 }} />
                  <Bar name="KIVU (page-aligned)" dataKey="ours" fill={t.ours} radius={[5, 5, 0, 0]} isAnimationActive={false} />
                  <Bar name="Scattered (H2O)" dataKey="h2o" fill={t.baseline2} radius={[5, 5, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ChartFrame>
            </div>
          </Reveal>

          <Reveal delay={40}>
            <div className="card" style={{ marginTop: "1.5rem" }}>
              <p className="eyebrow">The same numbers, exactly</p>
              <div className="chart-scroll">
                <table className="vtable">
                  <thead>
                    <tr>
                      <th>Memory ceiling</th>
                      <th>Blocks evicted</th>
                      <th>Pages freed, KIVU</th>
                      <th>Pages freed, scattered</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pagesByCeiling.map((r) => (
                      <tr key={r.ceiling}>
                        <td className="mono">{r.ceiling.toFixed(2)}</td>
                        <td className="mono">{r.oursEvicted.toFixed(3)}</td>
                        <td className="mono">{r.oursFreed.toFixed(3)}</td>
                        <td className="mono">{r.h2oFreed.toFixed(3)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="source-line mono">
                page-aligned accounting · {rm.nRows} measurements over {rm.nExamples} examples ·
                averaged over the whole range including the extremes, scattered eviction frees{" "}
                {rm.h2oPagesFreed.toFixed(3)}
              </p>
            </div>
          </Reveal>

          <Reveal delay={40}>
            <div className="card" style={{ marginTop: "1.5rem" }}>
              <p className="eyebrow">Why a page is like a restaurant table</p>
              <p style={{ marginBottom: "1rem" }}>
                A page of memory is freed only when it's completely empty, like a table
                you can only give away once every diner has left. Same number of diners
                sent home, very different number of tables you get back:
              </p>
              <div className="grid-2">
                <TableMetaphor freed={4} occupied={2} label="KIVU, evicts whole tables" />
                <TableMetaphor freed={0} occupied={6} label="Scattered, one diner left at each" />
              </div>
            </div>
          </Reveal>

          <Reveal delay={60}>
            <div style={{ marginTop: "1.5rem" }}>
              <ChartFrame
                title="The cascade: memory savings vs primal, as the count gets honest"
                height={300}
                summary={`Reported savings shrink from ${pct(Math.abs(hr.optimisticFree.stat))} optimistic to ${pct(Math.abs(hr.honestFree.stat))} for the honest free solver, then grow to ${pct(Math.abs(hr.honestPaged.stat))} for the honest page-aligned solver.`}
                source={<>honest recount · n={hr.n} · matched quality (ε) · 95% CI · savings shown as magnitude</>}
                explain={
                  <>
                    "Savings vs primal" means how much less memory the dual controller
                    holds than a fixed budget at the same quality. The optimistic count
                    flatters the free solver, and honest page-aligned counting cuts it
                    back down. But the page-aligned <em>solver</em>, the one that targets
                    the honest metric directly, recovers a far larger and real saving.
                  </>
                }
              >
                <BarChart data={cascade} margin={{ top: 20, right: 16, left: 0, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={t.grid} vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: t.muted, fontSize: 12 }} stroke={t.grid} />
                  <YAxis tick={{ fill: t.muted, fontSize: 12 }} stroke={t.grid} tickFormatter={pct} />
                  <Tooltip
                    contentStyle={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: 10, color: t.text }}
                    formatter={(v: number) => [pct(v), "saving vs primal"]}
                  />
                  <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                    {cascade.map((d, i) => (
                      <Cell key={i} fill={d.color} />
                    ))}
                    <LabelList dataKey="value" position="top" formatter={pct} style={{ fill: t.text, fontSize: 12, fontWeight: 600 }} />
                  </Bar>
                </BarChart>
              </ChartFrame>
            </div>
          </Reveal>

          <Reveal delay={40}>
            <Caveat title="The number that replaced a wrong one">
              <p>
                An earlier internal report claimed roughly {pct(Math.abs(hr.optimisticFree.stat))} memory
                savings. Counted honestly, that particular figure was worth about{" "}
                {pct(Math.abs(hr.honestFree.stat))}. The page-aligned solver, the one
                built for the honest metric, delivers{" "}
                <CIChip stat={Math.abs(hr.honestPaged.stat) * 100} lo={Math.abs(hr.honestPaged.hi) * 100} hi={Math.abs(hr.honestPaged.lo) * 100} decimals={1} suffix=" pts" />{" "}
                against the primal baseline. Part of that gap is our solver. Part is the
                baseline collapsing under honest accounting. We report the two apart
                rather than banking the sum. <Pill tone="neutral">honesty over headline</Pill>
              </p>
            </Caveat>
          </Reveal>

          <Reveal delay={40}>
            <figure style={{ marginTop: "1.5rem" }}>
              <img
                className="fig"
                src={`${import.meta.env.BASE_URL}data/figs/recount_honest_savings.png`}
                alt="Bar chart from the honest recount campaign showing memory savings versus the primal baseline per cell, with three bars each (optimistic, honest-free, honest-paged) and 95% confidence intervals, making the accounting correction visible."
                loading="lazy"
              />
              <figcaption className="source-line mono">
                Campaign figure · honest recount · savings vs primal per cell, n={hr.n}, three accountings, 95% CI
              </figcaption>
            </figure>
          </Reveal>
        </div>
      </section>
    </>
  );
}
