import { useEffect, useState } from "react";

// Recharts takes literal color strings, not CSS vars, so we read the resolved
// token values from the document and re-read them whenever the theme flips.
export interface ChartTheme {
  ours: string;
  baseline1: string;
  baseline2: string;
  text: string;
  muted: string;
  grid: string;
  good: string;
  bad: string;
  warn: string;
  surface: string;
  border: string;
}

function read(): ChartTheme {
  const s = getComputedStyle(document.documentElement);
  const g = (n: string, fb: string) => s.getPropertyValue(n).trim() || fb;
  return {
    ours: g("--series-ours", "#1d4ed8"),
    baseline1: g("--series-baseline1", "#b45309"),
    baseline2: g("--series-baseline2", "#64748b"),
    text: g("--text", "#101828"),
    muted: g("--text-muted", "#475467"),
    grid: g("--border", "#e4e7ec"),
    good: g("--good", "#15803d"),
    bad: g("--bad", "#b91c1c"),
    warn: g("--warn", "#b45309"),
    surface: g("--surface", "#ffffff"),
    border: g("--border-strong", "#cfd4dc"),
  };
}

export function useChartTheme(): ChartTheme {
  const [theme, setTheme] = useState<ChartTheme>(read);
  useEffect(() => {
    const obs = new MutationObserver(() => setTheme(read()));
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);
  return theme;
}
