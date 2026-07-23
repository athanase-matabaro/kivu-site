import { useState, type ReactNode } from "react";
import { HelpCircle, ChevronDown } from "lucide-react";

// "What does this mean?" discloser: plain-language explanation under every
// visualization (mandate: 3 sentences max). Keyboard-operable, aria-expanded.
export function Discloser({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={`discloser ${open ? "open" : ""}`}>
      <button
        type="button"
        className="discloser-btn"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
      >
        <HelpCircle size={15} aria-hidden />
        What does this mean?
        <ChevronDown size={15} aria-hidden className="chev" />
      </button>
      {open && <div className="discloser-body">{children}</div>}
    </div>
  );
}

// Source attribution line under a chart.
export function SourceLine({ children }: { children: ReactNode }) {
  return <p className="source-line mono">{children}</p>;
}

// A confidence-interval chip, e.g. 0.92 [0.79 – 1.00].
export function CIChip({
  stat,
  lo,
  hi,
  decimals = 2,
  suffix = "",
}: {
  stat: number;
  lo: number;
  hi: number;
  decimals?: number;
  suffix?: string;
}) {
  const f = (v: number) =>
    v.toLocaleString("en-US", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  return (
    <span className="ci-chip mono">
      {f(stat)}
      {suffix}
      <span className="ci-range">
        95% CI [{f(lo)} – {f(hi)}]
      </span>
    </span>
  );
}

// A caveat / honesty box. The mandate insists on visible honest framing.
export function Caveat({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <aside className="caveat" role="note">
      {title && <p className="caveat-title">{title}</p>}
      <div>{children}</div>
    </aside>
  );
}

export function Pill({ tone = "neutral", children }: { tone?: "ours" | "warn" | "bad" | "good" | "neutral"; children: ReactNode }) {
  return <span className={`pill pill-${tone}`}>{children}</span>;
}
