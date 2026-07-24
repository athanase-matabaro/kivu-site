# Quality-Targeted, Page-Aligned KV-Cache Allocation for LLM Inference

## A measured-results white paper (mechanism withheld)

**Author:** Athanase Matabaro, Independent Researcher, Kampala, Uganda
**Version 2.0, July 2026**
**DOI:** [10.5281/zenodo.21527757](https://doi.org/10.5281/zenodo.21527757)
**Web:** [athanase-matabaro.github.io/kivu-site](https://athanase-matabaro.github.io/kivu-site/)
**Status:** Results disclosure. The mechanism, estimator construction, solver design and source code are proprietary and are not described here. Verification and demonstrations are available under agreement (Section 9).

---

## Abstract

The key-value cache is the largest memory consumer in long-context LLM inference, and the binding constraint on serving cost, latency and concurrency. Published compression methods share two structural weaknesses that the 2026 infrastructure literature documents plainly. They maximize quality under a *fixed memory budget*, which is the inverse of what an operator actually needs. And their token-scattered evictions return almost no real memory, because paged allocators reclaim only whole pages.

This paper reports measured results from a complete, test-covered research system built to address both. Four components: a proprietary online per-block distortion estimator, calibrated against ground truth (rank correlation 0.76 to 0.80 out of sample, at roughly 1.4 ms per block-level query); a quality-targeted allocation that minimizes memory subject to a quality objective, keeping the hardware ceiling as a hard guard; page-aligned eviction, where every freed block converts into a freed allocator page; and a fleet layer where one shared memory price coordinates N concurrent requests without a scheduler.

Headline numbers, with 95% bootstrap confidence intervals throughout. At a 25% memory budget, long-context retrieval accuracy holds at 0.92 [0.79, 1.00], in a regime where uniform quantization has *no feasible solution at all* and an attention-based eviction baseline collapses to 0.58, worst at mid-context. Under honest page-aligned accounting, the page-aware allocator is the only tested policy that actually holds its memory ceiling; scattered eviction frees **zero pages** at every ceiling from 0.60 down to 0.25, leaving its real memory at 100% of the FP16 footprint. At matched quality targets, page-aware allocation reduces really-held memory by 32.5 points of the FP16 footprint [−36.0, −28.8] against a fixed-budget baseline. In multi-request serving, one shared price serves +37.9% more requests per GiB [+34.6, +89.9 req/GiB] than equal quotas, and degrades gracefully instead of crushing individual requests. A separate decoding study finds no super-linear error accumulation along generated trajectories: every scaling-exponent interval contains 1, and per-step divergence falls rather than grows.

Everything was produced on a CPU-only laptop with a 1B-parameter open model, under a pre-registered falsifiable protocol, with 272 automated tests including bit-exact non-regression guards, and is sealed by cryptographic timestamp (Section 8). Section 6 states every limitation, including two pre-registered criteria that were **not** met.

---

## 1. The problem

Autoregressive inference is memory-bandwidth-bound. Every generated token re-reads the KV representations of the whole context. That cache grows linearly with context length and batch size, routinely exceeds the model weights at long context, and sets, at first order, the cost per served token, the attainable context length, and how many requests one accelerator can hold.

Three families of mitigation exist in the literature: quantization, eviction, and budget allocation. Architectural changes such as latent attention are a separate game, orthogonal to this work and cumulative with it. What the 2026 engineering literature adds is a pair of collisions between those three families and real serving stacks.

**The accounting problem.** Paged allocators reclaim memory only when a page holds no live data. Evict scattered tokens and survivors remain in nearly every page, so the reported saving is largely fictional. Studies that evaluate by masking a full cache measure quality, not memory.

**The objective problem.** Fixing a memory budget and maximizing quality answers a question no operator asks. Operators ask the converse: hold a service quality, and spend as little memory as possible. Inverting the problem requires an online measure of compression damage. No published method has one.

## 2. Claims

Deliberately narrow, and each tied to a measurement below.

**C1.** An online, per-block, calibrated distortion estimator for KV-cache decisions is feasible and cheap (5.1).

**C2.** Quality-targeted allocation, minimizing memory subject to a quality objective with a hard memory ceiling as guard, is solvable exactly with the same machinery as budget-targeted allocation. The quality commitment it supports is statistical, a measured violation rate, not a hard bound (5.3).

**C3.** Page-aligned eviction converts evicted blocks into freed pages exactly, at no detectable quality cost, where scattered eviction frees essentially nothing (5.4). Under honest accounting, that alignment rather than allocation finesse is what produces real savings (5.5).

**C4.** One memory price shared across concurrent requests serves more requests per unit memory than equal quotas, and concentrates degradation on the requests that can best absorb it, with no scheduler and no priority rules (5.6).

**C5.** In the decoding regime, compression errors do not accumulate super-linearly along generated trajectories at the scales tested. Damage arrives as discrete flips at low-margin decision points, not as continuous drift (5.7).

Not claimed: any advantage in raw compression ratio over architectural approaches; any advantage over uniform quantization at budgets of 50% or more, where our own measurements show none; hard quality guarantees; validation on production-scale models or real GPU engines.

## 3. The system, described as a black box

The system picks, for each contiguous block of the KV cache (a fixed window of tokens within one layer and one KV head), a precision level from {FP16, INT8, INT4, INT2, masked eviction}. A proprietary online estimator scores compression damage; a closed-loop controller drives the decision in one of two modes. Budget mode is the classical one: least predicted damage under a memory budget. Quality mode is the dual: least memory subject to a damage target, with the hardware ceiling retained as a hard guard. Eviction decisions are taken at allocator-page granularity, so an eviction frees a page an allocator can actually reuse. A fleet layer shares one price signal across concurrent requests. Attention-sink and recency protections apply throughout.

The estimator's inputs, its construction and calibration, and the solver's decision rules are proprietary and not described here.

## 4. Protocol

**Setup.** Llama-3.2-1B-Instruct, CPU float32, eager attention, commodity laptop (Intel i5, 16 GB RAM). Every random draw seeded. Every campaign resumable and crash-safe. Every artifact hash-addressed. 272 automated tests, including bit-exact non-regression guards: at full budget, or with quality tolerance set to infinity, every code path reproduces the reference generation token for token and logit for logit.

**Ground truth.** Compression damage is referenced to the KL divergence of output logits, computed in float64, between compressed-cache and intact-cache runs. Untouched-cache witnesses return exactly zero.

**Tasks.** Teacher-forced perplexity on held-out texts, scored on common support across policies. Needle-in-a-haystack retrieval at depths 0.1, 0.5 and 0.9 in 512-token contexts. Multi-step arithmetic chain reasoning, few-shot, the regime where accumulation should hurt most.

**Statistics.** 95% bootstrap intervals (1,000 to 2,000 resamples, fixed seeds), paired on examples wherever policies are compared. Structural infeasibility is reported as a first-class result, not dropped. Comparability rules were pre-registered: cells with under 50% active compression are excluded from comparative tables.

**Honest memory accounting.** Following the reclamation rule of paged allocators, a page counts as freed only when all its blocks are evicted; an evicted block inside a surviving page counts at full size. Sections 5.4 to 5.6 apply this accounting to every arm, baselines and our own earlier configurations included.

**Falsifiability.** Each phase carried a pre-registered success criterion. Two were not met, and are reported as such in 5.3 and 6.

## 5. Results

### 5.1 The estimator

Out-of-sample rank correlation with ground-truth KL: 0.80 at INT4, 0.80 at INT2, 0.76 at masked eviction. INT8 sits at 0.66, a grey zone with low stakes, since INT8 damage is close to the noise floor. Cost is about 1.4 ms per block-level query, roughly 3,000 times cheaper than the ground-truth measurement it approximates. A far lighter single-signal fallback retains 0.65 to 0.80.

One finding here has value for anyone building instruments in this area. Eviction simulated by zeroing K and V is not eviction. It damages about 50 times more than attention-masked eviction, and the two damage patterns are nearly uncorrelated (rank correlation 0.196). Work that uses zeroing as an eviction proxy is measuring a different phenomenon.

### 5.2 Budget mode against baselines

At 50% budget, adaptive allocation and uniform quantization are statistically indistinguishable on every task. We report that plainly: a pre-registered criterion was only partly met, and adaptivity buys nothing here.

Its value shows up as *existence* at aggressive budgets. At 25%, uniform quantization has no feasible solution at all (40 of 40 structural infeasibilities). The attention-accumulation baseline collapses, and does so worst in mid-context, scoring 1/8 at depth 0.5, the familiar lost-in-the-middle signature. Our allocation holds 0.92 [0.79, 1.00] on needle retrieval and a perplexity ratio of 1.05. Paired differences against that baseline: +0.50 [+0.29, +0.71] at 50% budget, +0.33 [+0.13, +0.54] at 25%.

Chain reasoning degrades at 25% for every policy tested, ours included (0.25 against a 0.5625 reference). Section 5.7 was designed around that failure.

### 5.3 Quality mode

With per-task targets calibrated out of sample, the dual controller holds task scores with no detected degradation (aggregate score difference −0.06 [−0.17, +0.02]) while consuming only what the content requires. Quality mode also runs marginally faster than budget mode, since it manages less memory.

The commitment it supports is statistical. Against a 5% target violation rate, the measured rate was 10.4%. **That pre-registered criterion was not met**, and per-task analysis shows chain reasoning cannot currently be held to 5% with this class of estimator. An inter-window memory drift pathology, a transient 1.59x overshoot, was removed structurally: 0.897x after the fix, for 1.6% added time.

### 5.4 Apparent savings against real savings

At matched eviction fractions, under honest accounting:

| Policy | Blocks evicted | Pages actually freed | Apparent-vs-real gap |
|---|---|---|---|
| Ours, page-aligned | 0.222 | **0.222** | **0.000** |
| Ours, page-blind ablation | 0.261 | 0.061 | 0.200 |
| H2O-style scattered | 0.222 | 0.058 | 0.164 |

The aggregate row for scattered eviction hides the shape of the result, so here it is by ceiling. From 0.60 down to 0.25, which is the entire operational range, scattered eviction frees **zero pages**, and its real memory stays at 100% of the FP16 footprint. Pages only start coming back by statistical accident at extreme eviction rates (0.023 at ceiling 0.20, 0.326 at ceiling 0.10). The 0.058 above is the average across all ceilings, extremes included.

Our conversion is exact at every ceiling. The alignment constraint costs no detectable quality: paired score difference 0.000 [−0.19, +0.19].

The ablation row is a deliberate self-test. Our own solver, stripped of page awareness and measured honestly, does worse than the baseline. Optimistic accounting does not merely overstate savings. It drives actively bad decisions, and the ablated solver's real memory is non-monotone in its own budget.

### 5.5 Re-counting the dual's savings honestly

Every dual-versus-fixed-budget comparison, re-counted under honest accounting: the page-blind dual's advertised saving of about 15 points shrinks to 4.7 [−7.1, −2.5], and vanishes entirely at loose ceilings. The page-aware dual saves 32.5 points of the FP16 footprint [−36.0, −28.8], significant in every cell, at loose ceilings (−22.3 [−26.1, −18.8]) and tight ones (−42.7 [−45.6, −39.9]) alike.

Part of that tight-ceiling figure reflects the baseline collapsing rather than us improving. Tighten a scatter-evicting baseline's budget and its really-held memory *rises*. The exact formulation, which we use everywhere: under honest accounting, the page-aware allocator is the only tested policy that respects its memory ceiling.

### 5.6 One price, N requests

Across 54 cells (3 workload mixes, fleet sizes 4, 8 and 16, two pressure levels), against an equal-quota baseline running the *same* page-aware solver, so no accounting asymmetry favours us: **+61.9 requests served per GiB [+34.6, +89.9]**, means of 225 against 163, roughly +37.9%.

The mechanism was measured, not assumed. The quota baseline simultaneously over-serves tolerant requests (median damage at 0.42x their own quality target, fidelity spent for nothing) and crushes fragile ones (up to 10.3x target). The shared price degrades gracefully instead: median 1.04x, worst case 2.16x. Under saturation, the rank correlation between a request's content tolerance and the quality it gives up is +0.41 [+0.14, +0.64], which is the fairness property the design predicts, arriving without any priority heuristic.

Measured quality violation rates against the 5% target, fleet-wide: ours 17.7%, equal quotas 25.3%, scattered eviction 57.1%. Better than both baselines, and still above target. The same limitation as 5.3, restated at fleet scale.

Against a scattered-eviction fleet the gap is larger (+134 req/GiB), but it is dominated by that baseline's honest-accounting collapse, which defers 76 of 168 requests. We report it as such rather than as a win.

### 5.7 Does damage snowball during decoding?

A physics-style study, with fixed manual allocations, no controller, and blocks paired across regimes. Trajectory divergence was measured under k compressed blocks during 128-token autoregressive generation, against the same blocks in prefix-only mode.

In all four content-by-level cells, the scaling exponent's interval contains 1 (point estimates 0.85 to 1.14), and the paired decode-minus-prefix differences contain 0. Per-step divergence *decreases* along trajectories: accumulating clean context dilutes the perturbation instead of amplifying it. Free-running divergence, when it happens, arrives as a discrete flip at a low-margin decision point (median first divergence at step 50 to 71 under eviction), not as drift.

Stated with the care it deserves: this is a non-refutation at the protocol's power. It would catch exponents around 1.5 and above. It cannot separate 1.0 from 1.2.

The consequence matters more than the exponent. The reasoning collapse in 5.2 is more plausibly a *policy* effect, the controller evicting a block that a later reasoning step needed, than an accumulation physics. That is a fixable problem, and a concrete direction: reasoning-aware protection.

## 6. Limitations, in full

Research scale throughout: a 1B-parameter model, CPU float32, contexts of roughly 0.5k to 1.4k tokens. Generalization to 8B-plus models and 128k contexts is untested.

Memory results come from a **paged-accounting simulator** faithful to allocator reclamation rules, not from a real GPU engine. No vLLM or SGLang integration is claimed or implied.

The quality commitment is a statistical service objective with a measured violation rate (10.4% against a 5% target, criterion not met), never a hard bound.

Where policies match on score, that means no difference was detected at the stated sample sizes (n = 6 to 24 per cell). It is not proven equivalence. No equivalence test was performed.

The estimator consumes attention statistics that fused production kernels do not expose. Three engineering paths exist (analytic prediction, sampling, fusing accumulation into the kernel). None is implemented here, and this is a genuine barrier to deployment.

Measured compute overhead of the full estimator path is 6.9% to 9.8% of decode time on this CPU and Python stack. The pre-registered target was under 5%, so **that criterion was not met either**. Our reading is that this is implementation cost rather than algorithmic cost, since the decision arithmetic is provably negligible, but the number stands as measured.

At budgets of 50% or more, uniform quantization suffices and adaptivity adds nothing. That is our own measurement, and it belongs in any presentation of this work.

Part of the fleet and memory gains against scattered-eviction baselines reflects those baselines collapsing under honest accounting rather than our solver improving. Both effects are separated wherever both apply.

## 7. What this means for an operator

Serving capacity, context length and cost per token are all KV-cache-bound. At research scale, these results say three things. Promising a quality level instead of enforcing a blind quota lets memory follow content instead of the other way round. Only page-aligned decisions turn compression into memory an allocator can hand back. And one shared price turns that reclaimed memory into roughly a third more requests per accelerator, degrading fairly under load rather than punishing whichever request happens to be fragile.

The next step is validation inside a production inference engine on GPU. That is what the author is looking for partners to do.

## 8. Verification

The full evidence corpus (source code, 17 work-package reports, raw JSON behind every figure in this paper, the 272-test suite) is sealed by SHA-256 and timestamped through OpenTimestamps, anchored in Bitcoin, on July 22, 2026.

Archive SHA-256: `be72bab9108eb09808a41cd504d4e197e35c49f84423728a683aae40e9c5cd8a`
OpenTimestamps proof: `kivu-evidence-2026-07-22.tar.gz.ots`
Results, figures and interactive visualisations: https://athanase-matabaro.github.io/kivu-site/

Any party may verify, under agreement, that the sealed corpus reproduces every number above. Independent reproduction of the *protocol*, meaning the tasks, the statistics and the honest accounting, is encouraged. The mechanism is not needed to check the falsifiable content of these claims.

## 9. Intellectual property and contact

The distortion estimator, the allocation solvers, the controllers and their implementations are proprietary and held as trade secrets. Patent protection may be pursued. This publication grants no license.

Demonstrations, technical due diligence, and partnership discussions, particularly GPU and engine validation:

**Athanase Matabaro**, Kampala, Uganda
matabaro.n.athanase@gmail.com
https://athanase-matabaro.github.io/kivu-site/

---

*This document discloses measured results and protocols. It deliberately omits how the estimator is built, how the solvers decide, and all implementation detail. Version 2.0, July 2026.*
