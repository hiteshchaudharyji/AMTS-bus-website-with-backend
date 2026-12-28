import { useState, useMemo, useEffect, useDeferredValue } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { useTheme } from "../../context/ThemeContext";
import { useAppData } from "../../context/AppDataContext";
import {
  FaLocationDot,
  FaClock,
  FaRoute,
  FaTicket,
  FaArrowRight,
  FaMapPin,
  FaXmark,
  FaRotateRight,
} from "react-icons/fa6";

const PAGE_SIZE = 9;

function parseMinutes(hhmm, fallback) {
  const m = String(hhmm || "").trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return fallback;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return fallback;
  return h * 60 + min;
}

function formatTime12(totalMins) {
  const minsInDay = ((totalMins % 1440) + 1440) % 1440;
  const h24 = Math.floor(minsInDay / 60);
  const m = minsInDay % 60;
  const period = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, "0")}:${String(m).padStart(2, "0")} ${period}`;
}

function buildDepartureSlots(route) {
  const start = parseMinutes(route.firstBus || route.start, 360);
  const end = parseMinutes(route.lastBus, 1320);
  const freqMatch = String(route.frequency || "").match(/(\d+)/);
  const headway = Math.max(
    5,
    Math.min(120, Number(route.headwayMinutes) || (freqMatch ? Number(freqMatch[1]) : 15))
  );

  const buckets = { Morning: [], Afternoon: [], Evening: [], Night: [] };
  for (let t = start; t <= end; t += headway) {
    const label = formatTime12(t);
    if (t < 720) buckets.Morning.push(label);
    else if (t < 1020) buckets.Afternoon.push(label);
    else if (t < 1260) buckets.Evening.push(label);
    else buckets.Night.push(label);
  }
  return {
    buckets,
    first: formatTime12(start),
    last: formatTime12(end),
    headway,
  };
}

export default function TimeTable() {
  const theme = useTheme();
  const { routes, routesLoading, routesError, refreshRoutes } = useAppData();
  const navigate = useNavigate();

  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const [typeFilter, setTypeFilter] = useState("all");
  const [sortType, setSortType] = useState("code");
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [selectedStation, setSelectedStation] = useState(null);
  const [fareFrom, setFareFrom] = useState(0);
  const [fareTo, setFareTo] = useState(0);

  useEffect(() => {
    if (!selectedRoute) return;
    const onKeyDown = (e) => {
      if (e.key === "Escape") setSelectedRoute(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [selectedRoute]);

  const serviceTypes = useMemo(() => {
    const unique = new Set(routes.map((r) => r.type).filter(Boolean));
    return ["all", ...Array.from(unique)];
  }, [routes]);

  const filteredRoutes = useMemo(() => {
    const q = deferredQuery.trim().toLowerCase();
    const data = routes.filter((r) => {
      if (typeFilter !== "all" && r.type !== typeFilter) return false;
      if (!q) return true;
      return (
        (r.title || "").toLowerCase().includes(q) ||
        String(r.code || "").toLowerCase().includes(q) ||
        (r.from || "").toLowerCase().includes(q) ||
        (r.to || "").toLowerCase().includes(q) ||
        (r.stations || []).some((s) => (s.name || "").toLowerCase().includes(q))
      );
    });

    if (sortType === "time") {
      return [...data].sort((a, b) =>
        String(a.firstBus || a.start || "").localeCompare(String(b.firstBus || b.start || ""))
      );
    }
    if (sortType === "code") {
      return [...data].sort((a, b) =>
        String(a.code || "").localeCompare(String(b.code || ""), undefined, { numeric: true })
      );
    }
    return data;
  }, [routes, deferredQuery, typeFilter, sortType]);

  const visibleRoutes = useMemo(
    () => filteredRoutes.slice(0, visibleCount),
    [filteredRoutes, visibleCount]
  );

  const openRouteDetails = (route) => {
    const stList = route.stations || [];
    setSelectedRoute(route);
    setFareFrom(0);
    setFareTo(stList.length > 1 ? stList.length - 1 : 0);
    setSelectedStation(stList[0] || null);
  };

  const calculatedFare = useMemo(() => {
    const stList = selectedRoute?.stations || [];
    if (stList.length < 2 || fareFrom === fareTo) return 0;
    const startFare = Number(stList[fareFrom]?.fareFromStart) || 0;
    const endFare = Number(stList[fareTo]?.fareFromStart) || 0;
    return Math.abs(endFare - startFare);
  }, [selectedRoute, fareFrom, fareTo]);

  const schedule = useMemo(
    () => (selectedRoute ? buildDepartureSlots(selectedRoute) : null),
    [selectedRoute]
  );

  return (
    <section
      style={{
        minHeight: "100vh",
        background: theme.bg,
        color: theme.text,
      }}
      className="px-4 sm:px-6 py-12 md:py-16"
    >
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-10">
          <div
            className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase mb-3"
            style={{ background: theme.redSoft, color: theme.red }}
          >
            <FaRoute aria-hidden="true" /> Live AMTS Network Timetable
          </div>
          <h1 className="text-3xl md:text-5xl font-black tracking-tight mb-3">
            Bus Timetable &amp; Intermediate Stops
          </h1>
          <p className="text-sm md:text-base max-w-xl mx-auto" style={{ color: theme.textMuted }}>
            Real AMTS routes loaded from MongoDB. Inspect first-to-last departures, stop timings,
            and stage-wise fares.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 mb-4 max-w-4xl mx-auto">
          <label htmlFor="timetable-search" className="sr-only">
            Search routes or stations
          </label>
          <input
            id="timetable-search"
            type="text"
            placeholder="Search route number, origin, destination or station..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            style={{
              background: theme.bg2,
              borderColor: theme.border,
              color: theme.text,
              boxShadow: theme.shadow,
            }}
            className="flex-1 px-4 py-3 rounded-2xl text-sm border outline-none focus:border-red-500 transition"
          />

          <label htmlFor="timetable-type" className="sr-only">
            Filter by bus type
          </label>
          <select
            id="timetable-type"
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setVisibleCount(PAGE_SIZE);
            }}
            style={{
              background: theme.bg2,
              borderColor: theme.border,
              color: theme.text,
            }}
            className="px-4 py-3 rounded-2xl text-sm border outline-none font-semibold cursor-pointer"
          >
            {serviceTypes.map((t) => (
              <option key={t} value={t}>
                {t === "all" ? "All Types" : t}
              </option>
            ))}
          </select>

          <label htmlFor="timetable-sort" className="sr-only">
            Sort routes
          </label>
          <select
            id="timetable-sort"
            value={sortType}
            onChange={(e) => setSortType(e.target.value)}
            style={{
              background: theme.bg2,
              borderColor: theme.border,
              color: theme.text,
            }}
            className="px-4 py-3 rounded-2xl text-sm border outline-none font-semibold cursor-pointer"
          >
            <option value="code">Route Code</option>
            <option value="time">First Departure</option>
          </select>

          <button
            type="button"
            onClick={refreshRoutes}
            disabled={routesLoading}
            style={{
              background: theme.bg2,
              borderColor: theme.border,
              color: theme.text,
            }}
            className="px-4 py-3 rounded-2xl text-sm border font-semibold hover:border-red-500 transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            aria-label="Refresh routes from database"
          >
            <FaRotateRight className={routesLoading ? "animate-spin" : ""} aria-hidden="true" />
            <span className="sm:hidden">Refresh</span>
          </button>
        </div>

        <div
          className="max-w-4xl mx-auto mb-8 text-xs flex justify-between items-center"
          style={{ color: theme.textMuted }}
        >
          <span>
            Showing {visibleRoutes.length} of {filteredRoutes.length} route
            {filteredRoutes.length === 1 ? "" : "s"}
          </span>
          <span>Stage fare: ₹5 – ₹30</span>
        </div>

        {routesError && (
          <div
            role="alert"
            className="max-w-2xl mx-auto mb-8 p-5 rounded-2xl border border-red-500/30 bg-red-500/10 text-red-500 text-sm flex flex-col sm:flex-row items-center justify-between gap-3"
          >
            <span>{routesError}</span>
            <button
              type="button"
              onClick={refreshRoutes}
              className="px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:opacity-90 transition cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}

        {routesLoading && routes.length === 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                style={{ background: theme.bg2, border: `1px solid ${theme.border}` }}
                className="h-60 rounded-3xl animate-pulse"
              />
            ))}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {visibleRoutes.length > 0 ? (
                visibleRoutes.map((route) => {
                  const stList = route.stations || [];
                  const first = route.firstBus || route.start || "—";
                  const last = route.lastBus || "—";
                  return (
                    <article
                      key={String(route.id)}
                      style={{
                        background: theme.bg2,
                        border: `1px solid ${theme.border}`,
                        boxShadow: theme.shadow,
                      }}
                      className="p-6 rounded-3xl flex flex-col justify-between space-y-4 hover:border-red-500 hover:-translate-y-1 transition-all duration-200 group"
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div
                          style={{ background: theme.redSoft, color: theme.red }}
                          className="min-w-12 h-12 px-2.5 rounded-2xl font-black text-base flex items-center justify-center"
                        >
                          {route.code}
                        </div>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-bold border ${
                            route.type === "Electric"
                              ? "bg-emerald-500/10 text-emerald-500 border-emerald-500/20"
                              : route.type === "Express"
                              ? "bg-amber-500/10 text-amber-500 border-amber-500/20"
                              : "bg-sky-500/10 text-sky-500 border-sky-500/20"
                          }`}
                        >
                          {route.type}
                        </span>
                      </div>

                      <div>
                        <h2 className="text-lg font-extrabold mb-1 group-hover:text-red-500 transition">
                          {route.title}
                        </h2>
                        <div className="text-xs font-mono space-y-1" style={{ color: theme.textMuted }}>
                          <div className="flex items-center gap-1.5">
                            <FaClock className="text-red-500" aria-hidden="true" />
                            First {first} · Last {last} ({route.frequency})
                          </div>
                          <div className="flex items-center gap-1.5">
                            <FaLocationDot className="text-sky-500" aria-hidden="true" />
                            {route.distance} km · {stList.length} Stops · Max ₹{route.fare}
                          </div>
                        </div>
                      </div>

                      {stList.length >= 2 && (
                        <div
                          className="flex items-center gap-1.5 pt-2 border-t text-[11px] truncate"
                          style={{ borderColor: theme.borderLight, color: theme.textSub }}
                        >
                          <span className="font-semibold truncate">
                            {(stList[0]?.name || "").split(" ")[0]}
                          </span>
                          <FaArrowRight className="text-[9px] opacity-60 flex-shrink-0" aria-hidden="true" />
                          {stList.length > 2 && (
                            <>
                              <span className="font-semibold truncate">
                                {(stList[Math.floor(stList.length / 2)]?.name || "").split(" ")[0]}
                              </span>
                              <FaArrowRight className="text-[9px] opacity-60 flex-shrink-0" aria-hidden="true" />
                            </>
                          )}
                          <span className="font-semibold truncate">
                            {(stList[stList.length - 1]?.name || "").split(" ")[0]}
                          </span>
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => openRouteDetails(route)}
                        style={{ background: theme.red, color: "#ffffff" }}
                        className="w-full py-3 rounded-xl font-bold text-xs shadow-md hover:opacity-90 transition flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <FaRoute aria-hidden="true" /> View Timetable &amp; Fare Calculator
                      </button>
                    </article>
                  );
                })
              ) : (
                <div className="col-span-full text-center py-12 text-sm" style={{ color: theme.textMuted }}>
                  {routes.length === 0
                    ? "No routes available in the database yet."
                    : `No bus routes found matching "${query}".`}
                </div>
              )}
            </div>

            {filteredRoutes.length > visibleCount && (
              <div className="mt-8 text-center">
                <button
                  type="button"
                  onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                  style={{
                    background: theme.bg2,
                    border: `1px solid ${theme.border}`,
                    color: theme.text,
                  }}
                  className="px-6 py-3 rounded-2xl text-sm font-bold hover:border-red-500 transition cursor-pointer"
                >
                  Load More Routes ({filteredRoutes.length - visibleCount} remaining)
                </button>
              </div>
            )}
          </>
        )}
      </div>

      <AnimatePresence>
        {selectedRoute && (
          <motion.div
            key="route-modal-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSelectedRoute(null)}
            style={{ background: "rgba(0,0,0,0.78)", backdropFilter: "blur(8px)" }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 overflow-y-auto"
          >
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-labelledby="route-modal-title"
              initial={{ scale: 0.94, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.94, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              style={{
                background: theme.bg2,
                border: `1px solid ${theme.border}`,
                boxShadow: theme.shadowLg,
                color: theme.text,
              }}
              className="w-full max-w-3xl rounded-3xl p-6 md:p-8 space-y-6 max-h-[90vh] overflow-y-auto relative"
            >
              <button
                type="button"
                onClick={() => setSelectedRoute(null)}
                style={{ color: theme.textMuted }}
                className="absolute top-4 right-4 w-9 h-9 rounded-lg flex items-center justify-center hover:bg-red-500/10 hover:text-red-500 transition cursor-pointer"
                aria-label="Close route details"
              >
                <FaXmark size={18} aria-hidden="true" />
              </button>

              <div
                className="flex flex-wrap items-center gap-4 border-b pb-4 pr-10"
                style={{ borderColor: theme.borderLight }}
              >
                <div
                  style={{ background: theme.red, color: "#ffffff" }}
                  className="min-w-14 h-14 px-3 rounded-2xl font-black text-xl flex items-center justify-center shadow-lg flex-shrink-0"
                >
                  {selectedRoute.code}
                </div>
                <div className="flex-1 min-w-0">
                  <h2 id="route-modal-title" className="text-xl md:text-2xl font-black">
                    {selectedRoute.title}
                  </h2>
                  <p className="text-xs" style={{ color: theme.textMuted }}>
                    {selectedRoute.type} Service · Trip: {selectedRoute.duration} · Distance:{" "}
                    {selectedRoute.distance} km
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    const id = selectedRoute.id;
                    setSelectedRoute(null);
                    navigate("/ticket-booking", { state: { routeId: id } });
                  }}
                  style={{ background: theme.red, color: "#ffffff" }}
                  className="px-4 py-2 rounded-xl text-xs font-bold hover:opacity-90 transition cursor-pointer"
                >
                  Book Ticket
                </button>
              </div>

              {schedule && (
                <div
                  style={{ background: theme.bg3, border: `1px solid ${theme.borderLight}` }}
                  className="p-4 rounded-2xl space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-sky-500">
                      <FaClock aria-hidden="true" /> Daily Departure Timetable
                    </div>
                    <span className="text-[11px] font-mono" style={{ color: theme.textMuted }}>
                      {schedule.first} → {schedule.last} (every {schedule.headway} min)
                    </span>
                  </div>
                  <div className="space-y-2.5 text-[11px]">
                    {Object.entries(schedule.buckets)
                      .filter(([, slots]) => slots.length > 0)
                      .map(([period, slots]) => (
                        <div key={period}>
                          <div className="font-bold mb-1" style={{ color: theme.textSub }}>
                            {period} ({slots.length})
                          </div>
                          <div className="flex flex-wrap gap-1.5 font-mono">
                            {slots.map((t) => (
                              <span
                                key={t}
                                style={{ background: theme.bg2, borderColor: theme.borderLight }}
                                className="px-2 py-0.5 rounded-md border"
                              >
                                {t}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {(selectedRoute.stations || []).length >= 2 && (
                <div
                  style={{ background: theme.bg3, border: `1px solid ${theme.borderLight}` }}
                  className="p-4 rounded-2xl space-y-3"
                >
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase text-emerald-500">
                    <FaTicket aria-hidden="true" /> Station-to-Station Fare Calculator
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="fare-from" className="text-[11px] font-semibold block mb-1">
                        Boarding Station (From):
                      </label>
                      <select
                        id="fare-from"
                        value={fareFrom}
                        onChange={(e) => setFareFrom(Number(e.target.value))}
                        style={{ background: theme.bg2, borderColor: theme.borderLight, color: theme.text }}
                        className="w-full p-2.5 rounded-xl text-xs border outline-none"
                      >
                        {selectedRoute.stations.map((st, idx) => (
                          <option key={st.id || idx} value={idx}>
                            Stop #{idx + 1}: {st.name} ({st.time})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label htmlFor="fare-to" className="text-[11px] font-semibold block mb-1">
                        Destination Station (To):
                      </label>
                      <select
                        id="fare-to"
                        value={fareTo}
                        onChange={(e) => setFareTo(Number(e.target.value))}
                        style={{ background: theme.bg2, borderColor: theme.borderLight, color: theme.text }}
                        className="w-full p-2.5 rounded-xl text-xs border outline-none"
                      >
                        {selectedRoute.stations.map((st, idx) => (
                          <option key={st.id || idx} value={idx}>
                            Stop #{idx + 1}: {st.name} ({st.time})
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div
                    className="flex justify-between items-center pt-2 border-t"
                    style={{ borderColor: theme.borderLight }}
                  >
                    <span className="text-xs font-semibold" style={{ color: theme.textMuted }}>
                      {fareFrom === fareTo ? "Select two different stops:" : "Estimated Station Fare:"}
                    </span>
                    <span className="text-lg font-black text-emerald-500">₹{calculatedFare}</span>
                  </div>
                </div>
              )}

              <div>
                <h3 className="text-sm font-extrabold uppercase tracking-wider mb-4 text-sky-500 flex items-center gap-2">
                  <FaMapPin aria-hidden="true" /> Complete Stop Timeline
                </h3>

                <div className="relative pl-6 space-y-3 before:absolute before:left-2.5 before:top-3 before:bottom-3 before:w-0.5 before:bg-red-500/40">
                  {(selectedRoute.stations || []).map((st, idx, list) => {
                    const isSelected = selectedStation?.id === st.id;
                    const isStart = idx === 0;
                    const isEnd = idx === list.length - 1;

                    return (
                      <button
                        key={st.id || idx}
                        type="button"
                        onClick={() => setSelectedStation(st)}
                        style={{
                          background: isSelected ? theme.redSoft : theme.bg3,
                          borderColor: isSelected ? theme.red : theme.borderLight,
                          color: theme.text,
                        }}
                        className="w-full text-left p-3.5 rounded-2xl border transition cursor-pointer relative"
                      >
                        <div
                          style={{
                            background: isStart || isEnd ? theme.red : "#0ea5e9",
                            borderColor: theme.bg2,
                          }}
                          className="absolute -left-[22px] top-4 w-4 h-4 rounded-full border-2 flex items-center justify-center text-[8px] text-white font-bold"
                          aria-hidden="true"
                        >
                          {idx + 1}
                        </div>

                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                          <div>
                            <div className="font-extrabold text-sm flex flex-wrap items-center gap-2">
                              {st.name}
                              {isStart && (
                                <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-500">
                                  ORIGIN
                                </span>
                              )}
                              {isEnd && (
                                <span className="text-[10px] px-2 py-0.5 rounded bg-red-500/20 text-red-500">
                                  TERMINAL
                                </span>
                              )}
                            </div>
                            <div className="text-xs" style={{ color: theme.textMuted }}>
                              Platform {st.platform || "—"} · Distance: {st.distance || "—"}
                            </div>
                          </div>

                          <div className="sm:text-right">
                            <div className="font-mono text-xs font-bold text-sky-500">
                              {st.time || "—"}
                            </div>
                            <div className="text-[10px]" style={{ color: theme.textSub }}>
                              From Start: ₹{st.fareFromStart ?? 0}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
