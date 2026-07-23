import { useEffect, useRef, useState, type ReactNode } from "react";

const prefersReduced = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

// Fade + 12px translate-up on first scroll into view, once. Under
// reduced-motion the content is shown immediately with no transform.
export default function Reveal({
  children,
  delay = 0,
  as: Tag = "div",
}: {
  children: ReactNode;
  delay?: number;
  as?: "div" | "section" | "li";
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(() => prefersReduced());

  useEffect(() => {
    if (shown) return;
    const el = ref.current;
    if (!el) return;

    // If it's already in view on mount, reveal now (no wait for a scroll).
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight && r.bottom > 0) {
      setShown(true);
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            setShown(true);
            io.disconnect();
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(el);

    // Safety net: never leave content invisible if the observer misfires
    // (slow device, background tab, headless capture). Reveal after 600ms.
    const t = window.setTimeout(() => {
      setShown(true);
      io.disconnect();
    }, 600);

    return () => {
      io.disconnect();
      window.clearTimeout(t);
    };
  }, [shown]);

  return (
    <Tag
      ref={ref as never}
      className={`reveal ${shown ? "in" : ""}`}
      style={{ transitionDelay: shown ? `${delay}ms` : "0ms" }}
    >
      {children}
    </Tag>
  );
}
