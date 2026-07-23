import type { ReactNode } from "react";
import { ResponsiveContainer } from "recharts";
import { Discloser, SourceLine } from "./Bits";

// Standard wrapper: title, an accessible text summary of the chart's key
// insight (screen-reader-summary rule), the responsive chart itself, a source
// attribution line, and a plain-language discloser.
export default function ChartFrame({
  title,
  summary,
  source,
  explain,
  height = 320,
  children,
}: {
  title: string;
  summary: string;
  source: ReactNode;
  explain: ReactNode;
  height?: number;
  children: ReactNode;
}) {
  return (
    <figure className="chart-card" style={{ margin: 0 }}>
      <figcaption className="chart-title">{title}</figcaption>
      <p className="sr-only">{summary}</p>
      <div className="chart-scroll">
        <div style={{ minWidth: 280 }}>
          <ResponsiveContainer width="100%" height={height}>
            {children as React.ReactElement}
          </ResponsiveContainer>
        </div>
      </div>
      <SourceLine>{source}</SourceLine>
      <Discloser>{explain}</Discloser>
    </figure>
  );
}
