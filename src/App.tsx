import { useEffect } from "react";
import { HashRouter, Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import TopBar from "./components/TopBar";
import Dashboard from "./pages/Dashboard";
import HowTo from "./pages/HowTo";
import Landing from "./pages/Landing";
import Levels from "./pages/Levels";
import Study from "./pages/Study";

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => window.scrollTo({ top: 0 }), [pathname]);
  return null;
}

// Keyed by level so switching levels starts a fresh session.
function StudyRoute() {
  const { level } = useParams();
  return <Study key={level} />;
}

// Hash URLs (#/levels) work on any static host without server rewrites.
export default function App() {
  return (
    <HashRouter>
      <ScrollToTop />
      <TopBar />
      <main>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/levels" element={<Levels />} />
          <Route path="/study/:level" element={<StudyRoute />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/how-to" element={<HowTo />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </HashRouter>
  );
}
