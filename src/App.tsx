import { Routes, Route, useLocation } from "react-router-dom";
import { useEffect } from "react";
import Nav from "./components/Nav";
import Footer from "./components/Footer";
import Home from "./pages/Home";
import TwoRegimes from "./pages/TwoRegimes";
import RealMemory from "./pages/RealMemory";
import Fleet from "./pages/Fleet";
import NoSnowball from "./pages/NoSnowball";
import Methodology from "./pages/Methodology";
import Verification from "./pages/Verification";
import Whitepaper from "./pages/Whitepaper";

export const PAGES = [
  { path: "/", label: "Home", el: <Home /> },
  { path: "/two-regimes", label: "Two Regimes", el: <TwoRegimes /> },
  { path: "/real-memory", label: "Real vs Paper Memory", el: <RealMemory /> },
  { path: "/fleet", label: "The Fleet", el: <Fleet /> },
  { path: "/no-snowball", label: "No Snowball", el: <NoSnowball /> },
  { path: "/methodology", label: "Methodology & Limits", el: <Methodology /> },
  { path: "/verification", label: "Verification", el: <Verification /> },
];

// Reachable and linked from the home page, the Verification page and the
// footer, but kept out of the primary nav: seven items already fill the bar at
// 1280px, and the white paper is a destination readers arrive at deliberately.
export const EXTRA_PAGES = [
  { path: "/whitepaper", label: "White paper", el: <Whitepaper /> },
];

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    const main = document.getElementById("main");
    if (main) main.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to main content
      </a>
      <ScrollToTop />
      <Nav />
      <main id="main" tabIndex={-1}>
        <Routes>
          {[...PAGES, ...EXTRA_PAGES].map((p) => (
            <Route key={p.path} path={p.path} element={p.el} />
          ))}
        </Routes>
      </main>
      <Footer />
    </>
  );
}
