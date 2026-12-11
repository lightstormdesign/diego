import "@/App.css";
import { Component, lazy, Suspense, useEffect } from "react";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import Home from "@/pages/Home";
import { TrackingPixel } from "@/components/site/TrackingPixel";
import { FilmGrain } from "@/components/site/FilmGrain";
import { CursorFX } from "@/components/site/CursorFX";
import { SacredGeometryField } from "@/components/site/SacredGeometryField";
import { seoFor } from "@/data/seo";
import { SignupDialog } from "@/components/site/Forms";

// Home ships in the main bundle; every other page loads on its own, and is
// fetched in the background once Home has had the connection to itself
// (Burnell's).
const PAGES = {
  about: () => import("@/pages/About"),
  epk: () => import("@/pages/EPK"),
  contact: () => import("@/pages/Contact"),
  music: () => import("@/pages/Music"),
  tour: () => import("@/pages/Tour"),
  community: () => import("@/pages/Community"),
  mastermind: () => import("@/pages/ArtfulMastermind"),
  privacy: () => import("@/pages/Privacy"),
  connect: () => import("@/pages/Connect"),
};
const About = lazy(PAGES.about);
const EPK = lazy(PAGES.epk);
const Contact = lazy(PAGES.contact);
const Music = lazy(PAGES.music);
const Tour = lazy(PAGES.tour);
const Community = lazy(PAGES.community);
const ArtfulMastermind = lazy(PAGES.mastermind);
const Privacy = lazy(PAGES.privacy);
const Connect = lazy(PAGES.connect);
// the admin page: its own screen, never prefetched with the site
const Admin = lazy(() => import("@/pages/Admin"));
const PREFETCH_DELAY_MS = 8000;

// The site editor (/edit): its own screen, none of the site's effects (Jenn
// Rock's editor). Its code is a separate file. A tab opened before a new
// deploy (every Publish makes one) asks for the old file, which no longer
// exists, so a failed load reloads the page once to pick up the current one.
const RELOADED_KEY = "editor-reloaded-at";
const EditorApp = lazy(() =>
  import("@/admin/AdminApp").catch((err) => {
    try {
      const last = Number(sessionStorage.getItem(RELOADED_KEY)) || 0;
      if (Date.now() - last > 30000) {
        sessionStorage.setItem(RELOADED_KEY, String(Date.now()));
        window.location.reload();
        return new Promise(() => {});
      }
    } catch {}
    throw err;
  }),
);
const editorScreen = "flex min-h-screen flex-col items-center justify-center gap-4 bg-[#08090a] px-6 text-center text-white/70";

// If the editor still can't load (or crashes), say so instead of a black page.
class EditorBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className={editorScreen}>
        <p>The editor didn't load. This usually fixes itself with a reload.</p>
        <button type="button" onClick={() => window.location.reload()} className="rounded-full bg-white px-5 py-2.5 text-sm font-medium text-black">
          Reload
        </button>
      </div>
    );
  }
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  }, [pathname]);
  return null;
}

// The tab title and description follow the page (the server already writes
// them into each page's HTML; this keeps them right as visitors move around)
function PageMeta() {
  const { pathname } = useLocation();
  useEffect(() => {
    const seo = seoFor(pathname);
    document.title = seo.title;
    document.querySelector('meta[name="description"]')?.setAttribute("content", seo.description);
  }, [pathname]);
  return null;
}

function Site() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (pathname === "/edit" || pathname.startsWith("/edit/")) return undefined;
    const t = setTimeout(() => Object.values(PAGES).forEach((load) => load().catch(() => {})), PREFETCH_DELAY_MS);
    return () => clearTimeout(t);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (pathname === "/edit" || pathname.startsWith("/edit/")) {
    return (
      <EditorBoundary>
        <Suspense fallback={<div className={editorScreen}>Loading the editor…</div>}>
          <Routes>
            <Route path="/edit/*" element={<EditorApp />} />
          </Routes>
        </Suspense>
      </EditorBoundary>
    );
  }
  return (
    <>
      <ScrollToTop />
      <PageMeta />
      <TrackingPixel />
      <SacredGeometryField />
      <FilmGrain />
      <CursorFX />
      <SignupDialog />
      <Suspense fallback={<div className="min-h-screen bg-black" />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/epk" element={<EPK />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/music" element={<Music />} />
          <Route path="/tour" element={<Tour />} />
          <Route path="/community" element={<Community />} />
          <Route path="/artful-mastermind" element={<ArtfulMastermind />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/connect" element={<Connect />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </Suspense>
    </>
  );
}

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Site />
      </BrowserRouter>
    </div>
  );
}

export default App;
