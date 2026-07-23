// data.ts: the single mapping from sanitized campaign JSON (public/data/*) to
// the typed values the UI renders.
//
// Two rules hold here, and an audit exists because one of them was broken:
//
//   1. Every number the site shows is READ from a JSON file. Not one is typed
//      in. Four gauge values were once hard-coded in this file with a comment
//      calling them "illustrative", and they reached the page carrying a source
//      line. scripts/check_data.mjs now fails the build on any displayed number
//      it cannot trace back to a published field, so that cannot recur silently.
//   2. If an expected field is missing, `req()` throws at import time. A wrong
//      or blank figure should break the build, never ship.
//
// The JSONs are imported statically (Vite bundles them at build), so the site
// has zero runtime network dependency.

import regimes from "../../public/data/regimes_summary.json";
import criteria from "../../public/data/criteria_summary.json";
import pages from "../../public/data/pages_summary.json";
import recount from "../../public/data/recount_summary.json";
import fleetJson from "../../public/data/fleet_summary.json";
import scaling from "../../public/data/scaling_summary.json";
import divergence from "../../public/data/divergence_curves.json";
import overhead from "../../public/data/overhead_summary.json";

// ---- strict access helpers -------------------------------------------------
function req<T>(v: T | undefined | null, path: string): T {
  if (v === undefined || v === null) {
    throw new Error(`data.ts: missing required field "${path}"`);
  }
  return v;
}
function num(v: unknown, path: string): number {
  const n = typeof v === "number" ? v : NaN;
  if (!Number.isFinite(n)) throw new Error(`data.ts: "${path}" is not a finite number (${v})`);
  return n;
}

export interface CI {
  stat: number;
  lo: number;
  hi: number;
}
const ci = (stat: number, lo: number, hi: number): CI => ({ stat, lo, hi });

// ---------------------------------------------------------------------------
// Comparative campaign: the two regimes
// ---------------------------------------------------------------------------
const r = regimes as any;
const needle = req(r.tasks?.needle, "regimes.tasks.needle");
const reasoning = req(r.tasks?.reasoning, "regimes.tasks.reasoning");

function needleCell(policy: string, budget: string): { rate: number | null; ci: CI | null; solved: boolean } {
  const cell = needle?.[policy]?.[budget];
  if (!cell) throw new Error(`data.ts: regimes.needle.${policy}.${budget} missing`);
  if (cell.n_errors === cell.n && cell.success_rate === undefined) {
    return { rate: null, ci: null, solved: false }; // policy has no feasible solution
  }
  const c = cell.ci95 as number[] | undefined;
  return {
    rate: num(cell.success_rate, `regimes.needle.${policy}.${budget}.success_rate`),
    ci: c ? ci(cell.success_rate, c[0], c[1]) : null,
    solved: true,
  };
}

export const twoRegimes = {
  needle: {
    ours_25: needleCell("ours", "0.25"),
    ours_50: needleCell("ours", "0.5"),
    uniform_25: needleCell("uniform", "0.25"),
    uniform_50: needleCell("uniform", "0.5"),
    h2o_25: needleCell("h2o_like", "0.25"),
    h2o_50: needleCell("h2o_like", "0.5"),
  },
  // Depth breakdown at MATCHED budget. An audit found the page comparing our
  // 25% arm against the baseline's 50% arm while calling 50% "more generous";
  // the baseline in fact scores worse at 50% than at 25%, so that framing
  // flattered us. Both arms are kept, the matched one leads.
  needleByDepth: {
    ours_25: req(needle.ours?.["0.25"]?.by_depth, "regimes.needle.ours.0.25.by_depth"),
    h2o_25: req(needle.h2o_like?.["0.25"]?.by_depth, "regimes.needle.h2o_like.0.25.by_depth"),
    h2o_50: req(needle.h2o_like?.["0.5"]?.by_depth, "regimes.needle.h2o_like.0.5.by_depth"),
    depths: r.params?.needle_depths as number[],
  },
  reasoning: {
    fp16: ci(
      num(reasoning.fp16?.["1.0"]?.success_rate, "reasoning.fp16.rate"),
      reasoning.fp16["1.0"].ci95[0],
      reasoning.fp16["1.0"].ci95[1],
    ),
    ours_50: ci(reasoning.ours["0.5"].success_rate, reasoning.ours["0.5"].ci95[0], reasoning.ours["0.5"].ci95[1]),
    ours_25: ci(reasoning.ours["0.25"].success_rate, reasoning.ours["0.25"].ci95[0], reasoning.ours["0.25"].ci95[1]),
    h2o_25: ci(reasoning.h2o_like["0.25"].success_rate, reasoning.h2o_like["0.25"].ci95[0], reasoning.h2o_like["0.25"].ci95[1]),
  },
  n: {
    needle: num(r.params?.n_examples?.needle, "regimes.params.n_examples.needle"),
    reasoning: num(r.params?.n_examples?.reasoning, "regimes.params.n_examples.reasoning"),
    boot: num(r.params?.n_boot, "regimes.params.n_boot"),
  },
};

// ---------------------------------------------------------------------------
// Page-aligned accounting: real memory vs paper memory
// ---------------------------------------------------------------------------
const p = pages as any;
const head = req(p.headline, "pages.headline");
const pm = req(p.per_method, "pages.per_method");

export const realMemory = {
  oursPagesFreed: num(head.ours_paged_pages_freed_frac, "pages.headline.ours_paged_pages_freed_frac"),
  h2oPagesFreed: num(head.h2o_scattered_pages_freed_frac, "pages.headline.h2o_scattered_pages_freed_frac"),
  evictedMatched: num(head.ours_evicted_block_frac, "pages.headline.ours_evicted_block_frac"),
  memHeld: {
    ours: num(pm.ours_paged?.mean_pages_freed_frac, "pages.ours_paged.mean_pages_freed_frac"),
    h2o: num(pm.h2o_scattered?.mean_pages_freed_frac, "pages.h2o_scattered.mean_pages_freed_frac"),
  },
  // 128 measurement rows drawn from 4 examples. The two are reported apart:
  // quoting "n=128" alone overstates how many independent samples there are.
  nRows: num(pm.ours_paged?.n, "pages.ours_paged.n"),
  nExamples: num(p.meta?.n_examples, "pages.meta.n_examples"),
};

// The headline average hides the shape. Broken out by memory ceiling, scattered
// eviction frees no page at all across the whole operational band and only
// starts returning pages at eviction rates no operator would run at.
export interface CeilingRow {
  ceiling: number;
  oursFreed: number;
  h2oFreed: number;
  oursEvicted: number;
  h2oEvicted: number;
}
const byCeilingRaw = req((p as any).by_memory_ceiling, "pages.by_memory_ceiling");
export const pagesByCeiling: CeilingRow[] = Object.keys(byCeilingRaw)
  .sort((a, b) => Number(b) - Number(a))
  .map((k) => ({
    ceiling: Number(k),
    oursFreed: num(byCeilingRaw[k].ours_paged?.pages_freed_frac, `byCeiling.${k}.ours.freed`),
    h2oFreed: num(byCeilingRaw[k].h2o_scattered?.pages_freed_frac, `byCeiling.${k}.h2o.freed`),
    oursEvicted: num(byCeilingRaw[k].ours_paged?.evicted_block_frac, `byCeiling.${k}.ours.evicted`),
    h2oEvicted: num(byCeilingRaw[k].h2o_scattered?.evicted_block_frac, `byCeiling.${k}.h2o.evicted`),
  }));

// The band where scattered eviction returns nothing, to three decimals: the
// figure the home page leads with.
export const operationalBand = (() => {
  const zero = pagesByCeiling.filter((row) => Number(row.h2oFreed.toFixed(3)) === 0);
  return {
    rows: zero,
    highest: Math.max(...zero.map((z) => z.ceiling)),
    lowest: Math.min(...zero.map((z) => z.ceiling)),
    count: zero.length,
  };
})();

const b = recount as any;
const hb = req(b.headline, "recount.headline");
export const honestRecount = {
  optimisticFree: { stat: num(hb.optimistic_free?.diff, "recount.optimistic_free.diff"), lo: hb.optimistic_free.lo, hi: hb.optimistic_free.hi },
  honestFree: { stat: num(hb.honest_free?.diff, "recount.honest_free.diff"), lo: hb.honest_free.lo, hi: hb.honest_free.hi },
  honestPaged: { stat: num(hb.honest_paged?.diff, "recount.honest_paged.diff"), lo: hb.honest_paged.lo, hi: hb.honest_paged.hi },
  n: num(hb.honest_paged?.n, "recount.honest_paged.n"),
};

// ---------------------------------------------------------------------------
// Fleet allocation under a shared memory price
// ---------------------------------------------------------------------------
const f = fleetJson as any;
const pol = req(f.per_policy, "fleet.per_policy");
const vi = req(f.verdict_inputs, "fleet.verdict_inputs");
const policy = (key: string) => ({
  rpg: num(pol[key]?.requests_per_gib_mean, `fleet.${key}.rpg`),
  mem: num(pol[key]?.memory_frac_of_fp16_mean, `fleet.${key}.mem`),
  pages: num(pol[key]?.pages_freed_frac_mean, `fleet.${key}.pages`),
  viol: num(pol[key]?.quality_violation_rate_mean, `fleet.${key}.viol`),
});
export const fleet = {
  perPolicy: { ours: policy("fleet_dual"), fixed: policy("fixed_per_request"), h2o: policy("h2o_fleet") },
  rpgDiffVsFixed: ci(
    num(vi.requests_per_memory_ours_minus_fixed?.diff, "fleet.rpgdiff.diff"),
    vi.requests_per_memory_ours_minus_fixed.lo,
    vi.requests_per_memory_ours_minus_fixed.hi,
  ),
  equity: ci(
    num(vi.equity_correlation?.stat, "fleet.equity.stat"),
    vi.equity_correlation.lo,
    vi.equity_correlation.hi,
  ),
  nEquity: num(vi.equity_correlation?.n, "fleet.equity.n"),
  nCommon: num(f.n_common_cells, "fleet.n_common_cells"),
  nSaturated: num(f.n_saturated_cells_ours, "fleet.n_saturated_cells_ours"),
};
// Derived, not typed in: check_data recomputes this from the same two fields.
// Reported to one decimal, because rounding 37.9 up to 38 flatters us.
export const rpgRelPct =
  ((fleet.perPolicy.ours.rpg - fleet.perPolicy.fixed.rpg) / fleet.perPolicy.fixed.rpg) * 100;

// ---------------------------------------------------------------------------
// Temporal accumulation in decoding
// ---------------------------------------------------------------------------
const s = scaling as any;
const vis = req(s.verdict_inputs, "scaling.verdict_inputs");
export interface AlphaCell {
  key: string;
  content: string;
  level: string;
  alphaDecode: number;
  decodeCi: [number, number];
  alphaPrefix: number;
  prefixCi: [number, number];
  diff: number;
  diffCi: [number, number];
  excludesOne: boolean;
}
export const noSnowball = {
  cells: Object.entries(vis).map(([key, v]: [string, any]): AlphaCell => {
    const [content, level] = key.split("|");
    return {
      key,
      content,
      level,
      alphaDecode: num(v.alpha_decode, `scaling.${key}.alpha_decode`),
      decodeCi: v.alpha_decode_ci,
      alphaPrefix: num(v.alpha_prefix, `scaling.${key}.alpha_prefix`),
      prefixCi: v.alpha_prefix_ci,
      diff: num(v.paired_diff, `scaling.${key}.paired_diff`),
      diffCi: v.paired_diff_ci,
      excludesOne: Boolean(v.decode_ci_excludes_one),
    };
  }),
  anyExcludesOne: Object.values(vis).some((v: any) => v.decode_ci_excludes_one),
  protocol: {
    nReplicates: num(s.protocol?.n_replicates, "scaling.protocol.n_replicates"),
    nRows: num(s.protocol?.n_rows, "scaling.protocol.n_rows"),
    tGen: num(s.protocol?.t_gen, "scaling.protocol.t_gen"),
  },
  curves: (() => {
    const c = (divergence as any).curves ?? {};
    const pick = (k: string): number[] => req(c[k]?.kl_curve_mean, `divergence.curves.${k}`);
    return {
      proseInt4: pick("prose|INT4|k64"),
      proseEvict: pick("prose|EVICT_MASK|k64"),
      chainInt4: pick("chain|INT4|k64"),
      chainEvict: pick("chain|EVICT_MASK|k64"),
      nConfigs: num(c["prose|INT4|k64"]?.n_configs, "divergence.curves.n_configs"),
    };
  })(),
};

// ---------------------------------------------------------------------------
// Pre-registered criteria and the method's own cost
// ---------------------------------------------------------------------------
const c1b = criteria as any;
const vic = req(c1b.verdict_inputs, "criteria.verdict_inputs");
export const methodology = {
  qualityMatched: Boolean(vic.score_matched),
  violationRate: num(vic.quality_violation_rate, "criteria.violation_rate"),
  qualityTarget: num(vic.quality_target, "criteria.quality_target"),
  nExamples: num(vic.n_examples_total, "criteria.n_examples_total"),
};

// The full measured spread of the method's own decode-time cost. Quoting only
// the cheapest configurations would repeat the mistake this file exists to
// prevent, so the median and the worst case are published alongside the best.
const ov = overhead as any;
export const selfCost = {
  minPct: num(ov.overhead_pct_min, "overhead.min"),
  maxPct: num(ov.overhead_pct_max, "overhead.max"),
  medianPct: num(ov.overhead_pct_median, "overhead.median"),
  nConfigs: num(ov.n_configs, "overhead.n_configs"),
  nUnder10: num(ov.n_configs_under_10pct, "overhead.n_configs_under_10pct"),
};

// ---------------------------------------------------------------------------
// The four hero numbers
// ---------------------------------------------------------------------------
export const heroes = {
  accuracy: {
    value: twoRegimes.needle.ours_25.rate!,
    ci: twoRegimes.needle.ours_25.ci!,
    uniformSolved: twoRegimes.needle.uniform_25.solved,
  },
  pagesFreed: {
    band: operationalBand,
    avgH2o: realMemory.h2oPagesFreed,
    ours: realMemory.oursPagesFreed,
  },
  honestSaving: honestRecount.honestPaged,
  fleetGain: { relPct: rpgRelPct, diffCi: fleet.rpgDiffVsFixed },
};

export const meta = {
  model: "Llama-3.2-1B-Instruct",
  hardware: "CPU float32 (no GPU)",
  limitation:
    "An accounting simulator of memory scheduling, not a real inference engine. No GPU allocation, no vLLM/SGLang integration.",
};
