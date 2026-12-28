import React, { Suspense, lazy, useEffect } from "react";
import { Routes, Route, useLocation } from "react-router-dom";
import Layout from "./components/ui/Layout";
import { ThemeProvider, useTheme } from "./context/ThemeContext";
import { useAuth } from "./context/AuthContext";
import LoginModal from "./components/ui/LoginModal";
import { FaLock, FaShieldHalved, FaUser } from "react-icons/fa6";

// Route-level code splitting
const Home = lazy(() => import("./components/pages/Home"));
const Information = lazy(() => import("./components/pages/Information"));
const TimeTable = lazy(() => import("./components/pages/TimeTable"));
const PassStatus = lazy(() => import("./components/pages/PassStatus"));
const PassVerification = lazy(() => import("./components/pages/PassVerification"));
const LiveTracking = lazy(() => import("./components/pages/LiveTracking"));
const TicketBooking = lazy(() => import("./components/pages/TicketBooking"));
const ApplyPass = lazy(() => import("./components/pages/ApplyPage"));
const AdminPanel = lazy(() => import("./components/pages/AdminPanel"));
const NotFound = lazy(() => import("./components/pages/NotFound"));

const ROUTE_META = {
  "/": {
    title: "AMTS — Ahmedabad Municipal Transport Service",
    description:
      "Plan routes, book city bus tickets, track buses live, and manage digital AMTS bus passes in Ahmedabad.",
  },
  "/information": {
    title: "Discover Ahmedabad | AMTS City Guide",
    description: "Explore Ahmedabad's top landmarks and attractions connected by the AMTS bus network.",
  },
  "/time-table": {
    title: "Bus Timetable & Stops | AMTS",
    description: "Search AMTS routes, view intermediate stops, timings, and station-to-station fares.",
  },
  "/bus-routes": {
    title: "Bus Routes & Schedules | AMTS",
    description: "Browse Ahmedabad city bus routes with stop timelines and calculated fares.",
  },
  "/live-tracking": {
    title: "Live Bus Tracking | AMTS",
    description: "View active AMTS route maps, intermediate stop progression, and bus telemetry.",
  },
  "/pass-status": {
    title: "My Digital Bus Passes | AMTS",
    description: "Track your AMTS bus pass application status and view approved digital smart passes.",
  },
  "/pass-verification": {
    title: "Pass Verification | AMTS",
    description: "Look up and verify AMTS digital bus pass status and validity.",
  },
  "/apply-pass": {
    title: "Apply for Bus Pass | AMTS",
    description: "Submit your AMTS digital bus pass application with supporting document proof.",
  },
  "/ticket-booking": {
    title: "Book City Bus Ticket | AMTS",
    description: "Select a route, travel date, and passenger seats to book your AMTS journey.",
  },
  "/admin": {
    title: "Admin Operations | AMTS",
    description: "Manage AMTS bus routes, pass document approvals, and issued passes.",
  },
};

function RouteEffects() {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    const meta = ROUTE_META[pathname] || {
      title: "Page Not Found | AMTS",
      description: "The requested AMTS page could not be found.",
    };
    document.title = meta.title;
    const descTag = document.querySelector('meta[name="description"]');
    if (descTag) {
      descTag.setAttribute("content", meta.description);
    }
  }, [pathname]);

  return null;
}

function PageLoader() {
  const theme = useTheme();
  return (
    <div
      role="status"
      aria-live="polite"
      style={{ background: theme.bg, color: theme.textMuted }}
      className="min-h-[60vh] flex flex-col items-center justify-center gap-3"
    >
      <div
        style={{ borderTopColor: theme.red }}
        className="w-10 h-10 rounded-full border-4 border-red-500/20 animate-spin"
        aria-hidden="true"
      />
      <span className="text-xs font-semibold tracking-wider uppercase">Loading page…</span>
    </div>
  );
}

const UserProtectedRoute = ({ children }) => {
  const { user, openAuthModal } = useAuth();
  const theme = useTheme();

  if (!user) {
    return (
      <section
        style={{ background: theme.bg, color: theme.text }}
        className="min-h-[75vh] px-5 py-24 flex items-center justify-center text-center"
      >
        <div
          style={{ background: theme.bg2, border: `1px solid ${theme.border}`, boxShadow: theme.shadowLg }}
          className="p-8 md:p-12 rounded-3xl max-w-md w-full space-y-6"
        >
          <div
            style={{ background: theme.redSoft, color: theme.red }}
            className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl shadow-md"
            aria-hidden="true"
          >
            <FaUser />
          </div>
          <div>
            <div className="inline-block px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-red-500/15 text-red-500 mb-2">
              Authentication Required
            </div>
            <h1 className="text-2xl font-black">Please Sign In First</h1>
            <p className="text-xs mt-2" style={{ color: theme.textMuted }}>
              To protect user privacy and access digital bus pass services, sign in with your AMTS passenger account.
            </p>
          </div>

          <button
            type="button"
            onClick={openAuthModal}
            style={{ background: theme.red, color: "#ffffff" }}
            className="w-full py-3.5 rounded-xl font-extrabold text-sm shadow-xl hover:opacity-90 transition cursor-pointer flex items-center justify-center gap-2"
          >
            <FaUser aria-hidden="true" /> Sign In to Passenger Account
          </button>
        </div>
      </section>
    );
  }

  return children;
};

const AdminProtectedRoute = ({ children }) => {
  const { user, isAdmin, openAuthModal } = useAuth();
  const theme = useTheme();

  if (!user || !isAdmin) {
    return (
      <section
        style={{ background: theme.bg, color: theme.text }}
        className="min-h-[75vh] px-5 py-24 flex items-center justify-center text-center"
      >
        <div
          style={{ background: theme.bg2, border: `1px solid ${theme.border}`, boxShadow: theme.shadowLg }}
          className="p-8 md:p-12 rounded-3xl max-w-md w-full space-y-6"
        >
          <div
            className="w-16 h-16 rounded-2xl mx-auto flex items-center justify-center text-3xl bg-amber-500/15 text-amber-500"
            aria-hidden="true"
          >
            <FaLock />
          </div>
          <div>
            <div className="inline-block px-3 py-1 rounded-full text-xs font-extrabold uppercase bg-amber-500/15 text-amber-500 mb-2">
              Security Restriction
            </div>
            <h1 className="text-2xl font-black">Admin Access Restricted</h1>
            <p className="text-xs mt-2" style={{ color: theme.textMuted }}>
              The AMTS Operations Control Panel requires Administrator security credentials (ADMIN role).
            </p>
          </div>

          <button
            type="button"
            onClick={openAuthModal}
            style={{ background: "#f59e0b", color: "#000000" }}
            className="w-full py-3.5 rounded-xl font-extrabold text-sm shadow-xl hover:opacity-90 transition cursor-pointer flex items-center justify-center gap-2"
          >
            <FaShieldHalved aria-hidden="true" /> Login as AMTS Admin
          </button>
        </div>
      </section>
    );
  }

  return children;
};

const App = () => {
  return (
    <ThemeProvider>
      <RouteEffects />
      <LoginModal />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          <Route path="/" element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="information" element={<Information />} />
            <Route path="time-table" element={<TimeTable />} />
            <Route path="bus-routes" element={<TimeTable />} />
            <Route path="live-tracking" element={<LiveTracking />} />

            {/* Protected Passenger Routes */}
            <Route
              path="pass-status"
              element={
                <UserProtectedRoute>
                  <PassStatus />
                </UserProtectedRoute>
              }
            />
            <Route
              path="pass-verification"
              element={
                <UserProtectedRoute>
                  <PassVerification />
                </UserProtectedRoute>
              }
            />
            <Route
              path="apply-pass"
              element={
                <UserProtectedRoute>
                  <ApplyPass />
                </UserProtectedRoute>
              }
            />
            <Route
              path="ticket-booking"
              element={
                <UserProtectedRoute>
                  <TicketBooking />
                </UserProtectedRoute>
              }
            />

            {/* Protected Admin Control Panel Route */}
            <Route
              path="admin"
              element={
                <AdminProtectedRoute>
                  <AdminPanel />
                </AdminProtectedRoute>
              }
            />

            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </Suspense>
    </ThemeProvider>
  );
};

export default App;
