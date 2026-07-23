import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ErrorBar,
  Cell,
  LabelList,
} from "recharts";
import Reveal from "../components/Reveal";
import ChartFrame from "../components/ChartFrame";
import { Caveat, CIChip, Pill } from "../components/Bits";
import { useChartTheme } from "../components/useChartTheme";
import { twoRegimes as tr } from "../data/data";

export default function TwoRegimes() {
  const t = useChartTheme();

  // Needle accuracy at the aggressive 25% budget, by policy. uniform has NO
  // feasible solution, so it gets a distinct "no solution" marker.
  const needle25 = [
    {
      name: "KIVU (ours)",
      value: tr.needle.ours_25.rate!,
      err: [tr.needle.ours_25.rate! - tr.needle.ours_25.ci!.lo, tr.needle.ours_25.ci!.hi - tr.needle.ours_25.rate!],
      color: t.ours,
    },
    {
      name: "H2O-like",
      value: tr.needle.h2o_25.rate!,
      err: [tr.needle.h2o_25.rate! - tr.needle.h2o_25.ci!.lo, tr.needle.h2o_25.ci!.hi - tr.needle.h2o_25.rate!],
      color: t.baseline2,
    },
    {
      name: "Uniform quant.",
      value: 0,
      err: [0, 0],
      color: t.baseline1,
      noSolution: true,
    },
  ];

  // Depth breakdown at MATCHED budget. The baseline's 50% arm is kept as a
  // clearly labelled extra series, never as a substitute: it scores lower than
  // its own 25% arm, so leading with it would flatter us.
  const depths = tr.needleByDepth.depths ?? [0.1, 0.5, 0.9];
  const depthData = depths.map((d) => ({
    depth: `depth ${d}`,
    ours: (tr.needleByDepth.ours_25 as any)[String(d)] ?? null,
    h2o25: (tr.needleByDepth.h2o_25 as any)[String(d)] ?? null,
    h2o50: (tr.needleByDepth.h2o_50 as any)[String(d)] ?? null,
  }));

  return (
    <>
      <section className="page-head">
        <div className="container">
          <Reveal>
            <p className="eyebrow">Comparative campaign</p>
            <h1>The Two Regimes</h1>
            <p className="lede">
              At a generous budget everyone survives. Squeeze harder and the
              differences turn existential. Some baselines stop having a solution
              at all.
            </p>
          </Reveal>
        </div>
      </section>

      <section className="section">
        <div className="container stack">
          <Reveal>
            <ChartFrame
              title="Needle-in-a-haystack accuracy at 25% memory budget"
              height={340}
              summary={`At 25% memory, KIVU reaches ${tr.needle.ours_25.rate} accuracy, H2O-like ${tr.needle.h2o_25.rate}, and uniform quantization has no feasible solution.`}
              source={
                <>
                  comparative campaign · needle, n={tr.n.needle} · bootstrap {tr.n.boot} · 95% CI error bars
                </>
              }
              explain={
                <>
                  Each bar is the fraction of "needle" retrieval questions answered
                  correctly when the KV cache is squeezed to a quarter of its full size.
                  KIVU stays near-perfect; the scattered-eviction baseline drops by half;
                  uniform quantization can't even satisfy the constraint, so it has no bar.
                </>
              }
            >
              <BarChart data={needle25} margin={{ top: 20, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={t.grid} vertical={false} />
                <XAxis dataKey="name" tick={{ fill: t.muted, fontSize: 13 }} stroke={t.grid} />
                <YAxis domain={[0, 1]} tick={{ fill: t.muted, fontSize: 12 }} stroke={t.grid} />
                <Tooltip
                  contentStyle={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: 10, color: t.text }}
                  formatter={(v: number, _n, p: any) =>
                    p.payload.noSolution ? ["no feasible solution", "accuracy"] : [v.toFixed(4), "accuracy"]
                  }
                />
                <Bar dataKey="value" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                  {needle25.map((d, i) => (
                    <Cell key={i} fill={d.color} />
                  ))}
                  <ErrorBar dataKey="err" width={6} strokeWidth={1.5} stroke={t.text} direction="y" />
                  <LabelList
                    dataKey="value"
                    position="top"
                    formatter={(v: number) => (v === 0 ? "no solution" : v.toFixed(2))}
                    style={{ fill: t.text, fontSize: 12, fontWeight: 600 }}
                  />
                </Bar>
              </BarChart>
            </ChartFrame>
          </Reveal>

          <Reveal delay={60}>
            <ChartFrame
              title="Where accuracy is lost: retrieval depth, at matched budget"
              height={320}
              summary="At the same 25% budget, KIVU keeps accuracy across shallow, middle and deep positions while H2O-like collapses in the middle of the context, the classic lost-in-the-middle failure. The baseline's 50% arm is shown for reference and scores lower still."
              source={
                <>
                  comparative campaign · needle by depth, n={tr.n.needle} per arm · bootstrap {tr.n.boot}
                </>
              }
              explain={
                <>
                  "Depth" is where in the context the answer sits. Both leading series
                  run at the same 25% budget. The scattered-eviction baseline keeps the
                  edges and forgets the middle, the well-known "lost in the middle"
                  failure, while KIVU holds accuracy evenly. The third series is that
                  same baseline given twice the memory; it does not score better, which
                  is a property of the baseline rather than a point in our favour.
                </>
              }
            >
              <BarChart data={depthData} margin={{ top: 16, right: 16, left: 0, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={t.grid} vertical={false} />
                <XAxis dataKey="depth" tick={{ fill: t.muted, fontSize: 13 }} stroke={t.grid} />
                <YAxis domain={[0, 1]} tick={{ fill: t.muted, fontSize: 12 }} stroke={t.grid} />
                <Tooltip
                  contentStyle={{ background: t.surface, border: `1px solid ${t.border}`, borderRadius: 10, color: t.text }}
                />
                <Legend wrapperStyle={{ fontSize: 13 }} />
                <Bar name="KIVU · 25% budget" dataKey="ours" fill={t.ours} radius={[5, 5, 0, 0]} isAnimationActive={false} />
                <Bar name="H2O-like · 25% budget" dataKey="h2o25" fill={t.baseline2} radius={[5, 5, 0, 0]} isAnimationActive={false} />
                <Bar name="H2O-like · 50% budget (reference)" dataKey="h2o50" fill={t.baseline1} radius={[5, 5, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ChartFrame>
          </Reveal>

          <Reveal delay={80}>
            <Caveat title="The honest half of the story">
              <p>
                At a <strong>50% budget, uniform quantization matches us</strong> on the
                needle task. Our value was never universal dominance. It's{" "}
                <strong>existence at aggressive budgets</strong>, where the alternatives
                break or vanish. On sequential reasoning the picture is humbling for{" "}
                <em>everyone</em>: at 25% budget accuracy collapses to{" "}
                <CIChip stat={tr.reasoning.ours_25.stat} lo={tr.reasoning.ours_25.lo} hi={tr.reasoning.ours_25.hi} /> for
                KIVU too, against{" "}
                <CIChip stat={tr.reasoning.fp16.stat} lo={tr.reasoning.fp16.lo} hi={tr.reasoning.fp16.hi} /> at full
                precision. Something breaks in long generation that a fixed budget can't
                see, and we chase it down in <Pill tone="ours">No Snowball</Pill>.
              </p>
            </Caveat>
          </Reveal>
        </div>
      </section>
    </>
  );
}
