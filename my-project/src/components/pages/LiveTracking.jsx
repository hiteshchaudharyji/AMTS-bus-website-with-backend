import { useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "../../context/ThemeContext";
import { useAppData } from "../../context/AppDataContext";
import { FaClock, FaGauge, FaMapPin, FaShieldHalved } from "react-icons/fa6";

// Demo routes kept strictly inside LiveTracking so map simulation still works if backend is offline.
const DEMO_LIVE_ROUTES = [
  {
    id: "demo-101",
    code: "101",
    from: "RTO Circle",
    to: "Kalupur Terminus",
    title: "RTO Circle → Kalupur (Demo Telemetry)",
    type: "Regular",
    liveBus: {
      busNumber: "GJ-01-BV-1014",
      driver: "Demo Driver",
      speed: 32,
      eta: "5 min",
    },
    stations: [
      { id: "D101-1", name: "RTO Circle", time: "06:00 AM", distance: "0 km", lat: 23.0685, lng: 72.5812, platform: "P-1" },
      { id: "D101-2", name: "Vadaj", time: "06:10 AM", distance: "3.8 km", lat: 23.0681, lng: 72.5644, platform: "P-3" },
      { id: "D101-3", name: "Delhi Darwaja", time: "06:20 AM", distance: "6.9 km", lat: 23.0381, lng: 72.5882, platform: "P-2" },
      { id: "D101-4", name: "Kalupur Terminus", time: "06:28 AM", distance: "8.6 km", lat: 23.0292, lng: 72.6003, platform: "P-1" },
    ],
  },
  {
    id: "demo-501",
    code: "501",
    from: "Ujala Circle",
    to: "Vaishnodevi Circle",
    title: "Ujala Circle → Vaishnodevi (Demo Telemetry)",
    type: "Express",
    liveBus: {
      busNumber: "GJ-01-ET-5018",
      driver: "Demo Driver",
      speed: 44,
      eta: "3 min",
    },
    stations: [
      { id: "D501-1", name: "Ujala Circle (Sarkhej)", time: "06:00 AM", distance: "0 km", lat: 22.9764, lng: 72.4959, platform: "P-1" },
      { id: "D501-2", name: "ISCON Cross Road", time: "06:22 AM", distance: "8.0 km", lat: 23.0270, lng: 72.5063, platform: "P-3" },
      { id: "D501-3", name: "Gujarat High Court", time: "06:40 AM", distance: "14.8 km", lat: 23.0802, lng: 72.5244, platform: "P-3" },
      { id: "D501-4", name: "Vaishnodevi Circle", time: "06:58 AM", distance: "22.4 km", lat: 23.1362, lng: 72.5423, platform: "P-2" },
    ],
  },
];

export default function LiveTracking() {
  const theme = useTheme();
  const { routes: liveRoutes, routesLoading } = useAppData();
  const usingDemoFallback = !routesLoading && liveRoutes.length === 0;
  const routes = useMemo(
    () => (liveRoutes.length > 0 ? liveRoutes : usingDemoFallback ? DEMO_LIVE_ROUTES : []),
    [liveRoutes, usingDemoFallback]
  );

  const [selectedRouteId, setSelectedRouteId] = useState("");
  const [activeBusState, setActiveBusState] = useState({ routeKey: "", index: 0 });
  const [leafletReady, setLeafletReady] = useState(() => typeof window !== "undefined" && Boolean(window.L));
  const [mapError, setMapError] = useState(false);

  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const busMarkerRef = useRef(null);
  const routePolylineRef = useRef(null);
  const stationMarkersRef = useRef([]);

  const currentRoute =
    routes.find((r) => String(r.id) === String(selectedRouteId)) || routes[0] || null;
  const currentRouteKey = currentRoute ? `${usingDemoFallback ? "demo" : "live"}:${currentRoute.id}` : "";
  const activeBusIndex = activeBusState.routeKey === currentRouteKey ? activeBusState.index : 0;
  const validStations = useMemo(
    () =>
      (currentRoute?.stations || []).filter(
        (st) => Number.isFinite(Number(st.lat)) && Number.isFinite(Number(st.lng))
      ),
    [currentRoute]
  );
  const stations = validStations;

  // Wait for deferred Leaflet CDN script when landing directly on /live-tracking
  useEffect(() => {
    if (leafletReady || typeof window === "undefined") return;
    let attempts = 0;
    const timer = setInterval(() => {
      attempts += 1;
      if (window.L) {
        setLeafletReady(true);
        clearInterval(timer);
      } else if (attempts >= 40) {
        setMapError(true);
        clearInterval(timer);
      }
    }, 150);
    return () => clearInterval(timer);
  }, [leafletReady]);

  // Initialize and cleanly dispose the Leaflet map
  useEffect(() => {
    if (!leafletReady || !window.L || !mapRef.current || mapInstanceRef.current) return;

    const map = window.L.map(mapRef.current, {
      center: [23.0225, 72.5714],
      zoom: 13,
      zoomControl: true,
    });

    window.L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: "© OpenStreetMap contributors | AMTS GPS Telemetry",
      maxZoom: 18,
    }).addTo(map);

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      routePolylineRef.current = null;
      busMarkerRef.current = null;
      stationMarkersRef.current = [];
    };
  }, [leafletReady]);

  // Draw route polyline, station markers, and moving bus marker
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !window.L || !currentRoute || stations.length === 0) return;

    if (routePolylineRef.current) {
      map.removeLayer(routePolylineRef.current);
      routePolylineRef.current = null;
    }
    stationMarkersRef.current.forEach((m) => map.removeLayer(m));
    stationMarkersRef.current = [];
    if (busMarkerRef.current) {
      map.removeLayer(busMarkerRef.current);
      busMarkerRef.current = null;
    }

    const latLngs = stations.map((st) => [Number(st.lat), Number(st.lng)]);

    const polyline = window.L.polyline(latLngs, {
      color: "#C8102E",
      weight: 5,
      opacity: 0.85,
      lineCap: "round",
    }).addTo(map);
    routePolylineRef.current = polyline;

    if (latLngs.length >= 2) {
      map.fitBounds(polyline.getBounds(), { padding: [40, 40] });
    } else {
      map.setView(latLngs[0], 14);
    }

    stations.forEach((st, idx) => {
      const isStart = idx === 0;
      const isEnd = idx === stations.length - 1;

      const dotEl = document.createElement("div");
      dotEl.textContent = String(idx + 1);
      dotEl.style.cssText = `
        background: ${isStart ? "#10b981" : isEnd ? "#C8102E" : "#0ea5e9"};
        color: white;
        width: 24px;
        height: 24px;
        border-radius: 50%;
        display: flex;
        align-items: center;
        justify-content: center;
        font-size: 10px;
        font-weight: bold;
        border: 2px solid white;
        box-shadow: 0 4px 10px rgba(0,0,0,0.3);
      `;

      const customStationIcon = window.L.divIcon({
        className: "custom-station-icon",
        html: dotEl,
        iconSize: [24, 24],
        iconAnchor: [12, 12],
      });

      // Build popup with DOM textContent to prevent stored XSS from station data
      const popupEl = document.createElement("div");
      popupEl.style.cssText = "font-family: sans-serif; padding: 4px;";

      const titleEl = document.createElement("b");
      titleEl.style.color = "#C8102E";
      titleEl.textContent = `Stop #${idx + 1}: ${st.name || "Unknown"}`;
      popupEl.appendChild(titleEl);
      popupEl.appendChild(document.createElement("br"));

      const timeLine = document.createElement("span");
      timeLine.style.cssText = "font-size: 11px; color: #555;";
      timeLine.textContent = "Scheduled Arrival: ";
      const timeVal = document.createElement("b");
      timeVal.textContent = st.time || "—";
      timeLine.appendChild(timeVal);
      popupEl.appendChild(timeLine);
      popupEl.appendChild(document.createElement("br"));

      const metaLine = document.createElement("span");
      metaLine.style.cssText = "font-size: 11px; color: #555;";
      metaLine.textContent = `Platform: ${st.platform || "—"} · ${st.distance || ""}`;
      popupEl.appendChild(metaLine);

      const marker = window.L.marker([Number(st.lat), Number(st.lng)], { icon: customStationIcon })
        .addTo(map)
        .bindPopup(popupEl);

      stationMarkersRef.current.push(marker);
    });

    const first = stations[0];
    const busEl = document.createElement("div");
    busEl.textContent = `Route ${currentRoute.code || ""}`.trim();
    busEl.style.cssText = `
      background: linear-gradient(135deg, #C8102E, #E8192E);
      color: white;
      padding: 5px 10px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      gap: 4px;
      font-size: 12px;
      font-weight: bold;
      border: 2px solid white;
      box-shadow: 0 6px 18px rgba(200,16,46,0.5);
      white-space: nowrap;
    `;

    const busIcon = window.L.divIcon({
      className: "custom-bus-icon",
      html: busEl,
      iconSize: [74, 28],
      iconAnchor: [37, 14],
    });

    busMarkerRef.current = window.L.marker([Number(first.lat), Number(first.lng)], {
      icon: busIcon,
    }).addTo(map);
  }, [leafletReady, currentRoute, stations]);

  // Advance simulated bus stop index; pause while tab is hidden to save CPU
  useEffect(() => {
    if (stations.length < 2 || !currentRouteKey) return;

    let interval = null;
    const start = () => {
      if (interval !== null) return;
      interval = setInterval(() => {
        setActiveBusState((prev) => ({
          routeKey: currentRouteKey,
          index: prev.routeKey === currentRouteKey ? (prev.index + 1) % stations.length : 1 % stations.length,
        }));
      }, 4000);
    };
    const stop = () => {
      if (interval !== null) {
        clearInterval(interval);
        interval = null;
      }
    };
    const onVisibility = () => {
      if (document.hidden) stop();
      else start();
    };

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [stations, currentRouteKey]);

  const safeBusIndex = stations.length > 0 ? activeBusIndex % stations.length : 0;

  // Move marker in an effect rather than inside a state updater
  useEffect(() => {
    const target = stations[safeBusIndex];
    if (busMarkerRef.current && target) {
      busMarkerRef.current.setLatLng([Number(target.lat), Number(target.lng)]);
    }
  }, [safeBusIndex, stations]);

  if (!currentRoute) {
    return (
      <section
        style={{ background: theme.bg, color: theme.text }}
        className="min-h-[70vh] flex items-center justify-center px-6 py-20 text-center"
      >
        <div
          style={{ background: theme.bg2, border: `1px solid ${theme.border}` }}
          className="p-10 rounded-3xl max-w-md space-y-2"
        >
          <h1 className="text-2xl font-black">
            {routesLoading ? "Loading Routes…" : "No Active Routes"}
          </h1>
          <p className="text-sm" style={{ color: theme.textMuted }}>
            {routesLoading
              ? "Fetching live AMTS route map data from the server."
              : "Routes will appear here once configured by the AMTS administrator."}
          </p>
        </div>
      </section>
    );
  }

  const currentBusStation = stations[safeBusIndex] || null;
  const busNumber =
    currentRoute.liveBus?.busNumber || `GJ-01-AZ-${String(currentRoute.code || "000").padStart(4, "0")}`;

  return (
    <section
      style={{
        minHeight: "100vh",
        background: theme.bg,
        color: theme.text,
      }}
      className="px-4 sm:px-6 py-12 md:py-16"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
          <div>
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase mb-2"
              style={{ background: theme.redSoft, color: theme.red }}
            >
              <FaShieldHalved aria-hidden="true" /> Live Route Telemetry View
            </div>
            <h1 className="text-3xl md:text-5xl font-black tracking-tight">
              AMTS Live Fleet Tracking
            </h1>
            <p className="text-sm mt-1" style={{ color: theme.textMuted }}>
              Select a route to monitor bus progression, intermediate stops, and schedule details.
            </p>
          </div>

          <div className="w-full md:w-auto">
            <label htmlFor="live-tracking-route" className="sr-only">
              Select bus route to track
            </label>
            <select
              id="live-tracking-route"
              value={String(currentRoute.id)}
              onChange={(e) => {
                setSelectedRouteId(e.target.value);
                setActiveBusState({ routeKey: `${usingDemoFallback ? "demo" : "live"}:${e.target.value}`, index: 0 });
              }}
              style={{
                background: theme.bg2,
                borderColor: theme.border,
                color: theme.text,
                boxShadow: theme.shadow,
              }}
              className="w-full px-4 py-3 rounded-2xl font-bold text-sm border outline-none cursor-pointer"
            >
              {routes.map((r) => (
                <option key={String(r.id)} value={String(r.id)}>
                  Route {r.code}: {r.from} → {r.to}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div
            style={{
              background: theme.bg2,
              border: `1px solid ${theme.border}`,
              boxShadow: theme.shadowLg,
            }}
            className="lg:col-span-2 rounded-3xl overflow-hidden min-h-[420px] h-[500px] relative"
          >
            <div ref={mapRef} className="w-full h-full z-10" aria-label="Interactive route map" />

            {mapError && (
              <div className="absolute inset-0 z-20 flex items-center justify-center p-6 text-center bg-black/80 text-white">
                <p className="text-sm max-w-sm">
                  Unable to load map tiles right now. Check your internet connection or use the station progression list alongside this panel.
                </p>
              </div>
            )}

            <div className="absolute top-4 left-4 z-[400] bg-black/80 backdrop-blur-md text-white p-3.5 rounded-2xl border border-white/20 shadow-xl space-y-1 pointer-events-none">
              <div className="flex items-center gap-2 text-xs font-bold text-emerald-400">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" aria-hidden="true" />
                {usingDemoFallback ? "Demo Telemetry Active" : "Simulated Live Position"}
              </div>
              <div className="text-sm font-extrabold">Route {currentRoute.code}</div>
              <div className="text-[11px] text-slate-300">
                {stations.length} Station{stations.length !== 1 ? "s" : ""} Mapped
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div
              style={{
                background: theme.bg2,
                border: `1px solid ${theme.border}`,
                boxShadow: theme.shadow,
              }}
              className="p-6 rounded-3xl space-y-4"
            >
              <div
                className="flex justify-between items-center border-b pb-3"
                style={{ borderColor: theme.borderLight }}
              >
                <div>
                  <div className="font-extrabold text-base">{busNumber}</div>
                  <div className="text-xs" style={{ color: theme.textMuted }}>
                    Route #{currentRoute.code} ({currentRoute.type})
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">
                  ON TIME
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div style={{ background: theme.bg3, borderColor: theme.borderLight }} className="p-3 rounded-xl border">
                  <div className="flex items-center gap-1 mb-1" style={{ color: theme.textMuted }}>
                    <FaGauge className="text-sky-500" aria-hidden="true" /> Speed
                  </div>
                  <div className="text-lg font-black text-sky-500">
                    {currentRoute.liveBus?.speed ?? "—"} {currentRoute.liveBus?.speed ? "km/h" : ""}
                  </div>
                </div>

                <div style={{ background: theme.bg3, borderColor: theme.borderLight }} className="p-3 rounded-xl border">
                  <div className="flex items-center gap-1 mb-1" style={{ color: theme.textMuted }}>
                    <FaClock className="text-amber-500" aria-hidden="true" /> Next ETA
                  </div>
                  <div className="text-lg font-black text-amber-500">
                    {currentRoute.liveBus?.eta || "—"}
                  </div>
                </div>
              </div>

              <div
                style={{ background: theme.bg3, borderColor: theme.borderLight }}
                className="p-4 rounded-xl space-y-2 text-xs border"
              >
                <div className="flex justify-between gap-2">
                  <span style={{ color: theme.textMuted }}>Current Stop:</span>
                  <span className="font-bold text-red-500 text-right">
                    {currentBusStation?.name || "—"}
                  </span>
                </div>
                <div className="flex justify-between gap-2">
                  <span style={{ color: theme.textMuted }}>Driver:</span>
                  <span className="font-bold">{currentRoute.liveBus?.driver || "Unassigned"}</span>
                </div>
              </div>
            </div>

            <div
              style={{
                background: theme.bg2,
                border: `1px solid ${theme.border}`,
              }}
              className="p-6 rounded-3xl"
            >
              <h2 className="text-sm font-extrabold uppercase tracking-wider mb-4 flex items-center gap-2 text-sky-500">
                <FaMapPin aria-hidden="true" /> Station Progression
              </h2>

              <div className="space-y-2.5 max-h-[240px] overflow-y-auto pr-1 text-xs">
                {stations.map((st, idx) => {
                  const isCurrent = idx === safeBusIndex;
                  const isPassed = idx < safeBusIndex;

                  return (
                    <div
                      key={st.id || `${idx}-${st.name}`}
                      style={{
                        background: isCurrent ? theme.redSoft : theme.bg3,
                        borderColor: isCurrent ? theme.red : theme.borderLight,
                      }}
                      className="p-2.5 rounded-xl border flex items-center justify-between gap-2 transition"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold flex-shrink-0 ${
                            isCurrent
                              ? "bg-red-500 text-white"
                              : isPassed
                              ? "bg-emerald-500 text-white"
                              : "bg-slate-600 text-white"
                          }`}
                        >
                          {isPassed ? "✓" : idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className={`font-bold truncate ${isCurrent ? "text-red-500" : ""}`}>
                            {st.name}
                          </div>
                          <div className="text-[10px]" style={{ color: theme.textMuted }}>
                            Stop #{idx + 1} · {st.distance || "—"}
                          </div>
                        </div>
                      </div>
                      <div
                        className="font-mono text-[11px] font-bold flex-shrink-0"
                        style={{ color: isCurrent ? theme.red : theme.textSub }}
                      >
                        {st.time || "—"}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
