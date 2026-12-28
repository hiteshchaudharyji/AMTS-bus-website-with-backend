import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { apiService } from "../api/apiService";
import { getLocalTodayIso } from "../utils/dateUtils";
import { useAuth } from "./AuthContext";

const AppDataContext = createContext(null);

const ROUTES_CACHE_KEY = "amtsRoutesCacheV4";
const ROUTES_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes
const EMPTY_REVENUE = Object.freeze({
  today: 0,
  month: 0,
  year: 0,
  totalTrips: 0,
  verifiedPasses: 0,
  recentSales: [],
});

function readRoutesCache() {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(ROUTES_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.data) || Date.now() > parsed.expiresAt) {
      window.sessionStorage.removeItem(ROUTES_CACHE_KEY);
      return null;
    }
    return parsed.data;
  } catch {
    return null;
  }
}

function writeRoutesCache(data) {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      ROUTES_CACHE_KEY,
      JSON.stringify({ data, expiresAt: Date.now() + ROUTES_CACHE_TTL_MS })
    );
  } catch {
    // ignore storage quota errors
  }
}

function clearRoutesCache() {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(ROUTES_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
}

function computeRevenue(tickets, passes) {
  if (!Array.isArray(tickets) || tickets.length === 0) {
    const verifiedPasses = Array.isArray(passes)
      ? passes.filter((p) => p.status === "Active" || p.status === "Verified").length
      : 0;
    return { ...EMPTY_REVENUE, verifiedPasses };
  }

  const todayStr = getLocalTodayIso();
  const monthStr = todayStr.slice(0, 7);
  const yearStr = todayStr.slice(0, 4);

  let today = 0;
  let month = 0;
  let year = 0;

  for (const t of tickets) {
    const amount = Number(t.totalFare) || 0;
    const dateStr = String(t.createdAt || t.travelDate || "");
    if (dateStr.startsWith(todayStr)) today += amount;
    if (dateStr.startsWith(monthStr)) month += amount;
    if (dateStr.startsWith(yearStr)) year += amount;
  }

  const recentSales = tickets
    .slice()
    .sort((a, b) => String(b.createdAt || "").localeCompare(String(a.createdAt || "")))
    .slice(0, 10)
    .map((t) => ({
      id: t.id,
      route: t.routeCode || t.routeId,
      amount: Number(t.totalFare) || 0,
      date: String(t.createdAt || t.travelDate || "").slice(0, 10),
    }));

  const verifiedPasses = Array.isArray(passes)
    ? passes.filter((p) => p.status === "Active" || p.status === "Verified").length
    : 0;

  return {
    today,
    month,
    year,
    totalTrips: tickets.length,
    verifiedPasses,
    recentSales,
  };
}

export const AppDataProvider = ({ children }) => {
  const { user, token } = useAuth();
  const initialCached = useRef(readRoutesCache());

  const [routes, setRoutes] = useState(() => initialCached.current || []);
  const [routesLoading, setRoutesLoading] = useState(() => !initialCached.current);
  const [routesError, setRoutesError] = useState("");
  const [passesState, setPassesState] = useState({ ownerId: null, items: [] });
  const [ticketsState, setTicketsState] = useState({ ownerId: null, items: [] });
  const [isMongoConnected, setIsMongoConnected] = useState(() => Boolean(initialCached.current));

  const activeUserId = user && token ? user.id : null;
  const isAdmin = Boolean(activeUserId && String(user?.role || "").toUpperCase() === "ADMIN");
  const passes = useMemo(
    () => (activeUserId && passesState.ownerId === activeUserId ? passesState.items : []),
    [activeUserId, passesState]
  );
  const tickets = useMemo(
    () => (activeUserId && ticketsState.ownerId === activeUserId ? ticketsState.items : []),
    [activeUserId, ticketsState]
  );

  // Remove stale demo localStorage keys from older builds
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      window.localStorage.removeItem("amtsRoutesV3");
      window.localStorage.removeItem("amtsRevenueV3");
      window.localStorage.removeItem("amtsPassesV3");
    } catch {
      // ignore storage errors
    }
  }, []);

  const fetchRoutes = useCallback(async ({ force = false, signal } = {}) => {
    if (!force) {
      const cached = readRoutesCache();
      if (cached) {
        setRoutes(cached);
        setRoutesLoading(false);
        setRoutesError("");
        setIsMongoConnected(true);
        return cached;
      }
    }

    setRoutesLoading(true);
    setRoutesError("");
    try {
      const dbRoutes = await apiService.getRoutes({ signal });
      if (signal?.aborted) return null;
      const list = Array.isArray(dbRoutes) ? dbRoutes : [];
      setRoutes(list);
      setIsMongoConnected(true);
      writeRoutesCache(list);
      return list;
    } catch (error) {
      if (error?.name === "AbortError" || signal?.aborted) return null;
      setIsMongoConnected(false);
      setRoutesError(error?.message || "Backend server is offline. Unable to load live routes.");
      return null;
    } finally {
      if (!signal?.aborted) {
        setRoutesLoading(false);
      }
    }
  }, []);

  // Load public routes once on mount (uses 5-min session cache to minimize backend load)
  useEffect(() => {
    const controller = new AbortController();
    fetchRoutes({ force: !initialCached.current, signal: controller.signal });
    return () => controller.abort();
  }, [fetchRoutes]);

  // Load private user-scoped passes only when authenticated
  useEffect(() => {
    if (!activeUserId) return;

    let cancelled = false;
    apiService
      .getPasses()
      .then((dbPasses) => {
        if (!cancelled && Array.isArray(dbPasses)) {
          setPassesState({ ownerId: activeUserId, items: dbPasses });
          setIsMongoConnected(true);
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.warn("Unable to load passes from backend:", error.message);
          setPassesState({ ownerId: activeUserId, items: [] });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeUserId]);

  // Load real tickets only for ADMIN users (computes genuine revenue instead of fake numbers)
  useEffect(() => {
    if (!isAdmin) return;

    let cancelled = false;
    apiService
      .getTickets()
      .then((dbTickets) => {
        if (!cancelled && Array.isArray(dbTickets)) {
          setTicketsState({ ownerId: activeUserId, items: dbTickets });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          console.warn("Unable to load ticket revenue:", error.message);
          setTicketsState({ ownerId: activeUserId, items: [] });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isAdmin, activeUserId]);

  const revenue = useMemo(
    () => (isAdmin ? computeRevenue(tickets, passes) : EMPTY_REVENUE),
    [isAdmin, tickets, passes]
  );

  const refreshRoutes = useCallback(() => fetchRoutes({ force: true }), [fetchRoutes]);

  const addRoute = useCallback(async (route) => {
    const payload = {
      ...route,
      title: `${route.from} → ${route.to}`,
      duration: `${route.start} - ${route.end}`,
      stations: route.stations || [
        { id: `S-${Date.now()}-1`, name: route.from, time: route.start, distance: "0 km", lat: 23.0225, lng: 72.5714, platform: "P-1", fareFromStart: 0 },
        { id: `S-${Date.now()}-2`, name: route.to, time: route.end, distance: `${route.distance || 10} km`, lat: 23.0770, lng: 72.6260, platform: "P-2", fareFromStart: route.fare || 20 },
      ],
    };
    const savedRoute = await apiService.createRoute(payload);
    clearRoutesCache();
    setRoutes((prev) => {
      const next = [...prev, savedRoute];
      writeRoutesCache(next);
      return next;
    });
    return savedRoute;
  }, []);

  const removeRoute = useCallback(async (id) => {
    await apiService.deleteRoute(id);
    clearRoutesCache();
    setRoutes((prev) => {
      const next = prev.filter((route) => route.id !== id);
      writeRoutesCache(next);
      return next;
    });
  }, []);

  const updateRoute = useCallback(async (id, routeUpdates) => {
    const saved = await apiService.updateRoute(id, routeUpdates);
    clearRoutesCache();
    setRoutes((prev) => {
      const next = prev.map((route) => (String(route.id) === String(id) ? saved : route));
      writeRoutesCache(next);
      return next;
    });
    return saved;
  }, []);

  const setRouteSeats = useCallback((routeId, remainingSeats) => {
    setRoutes((prev) => {
      const next = prev.map((route) =>
        String(route.id) === String(routeId) ? { ...route, seats: remainingSeats } : route
      );
      writeRoutesCache(next);
      return next;
    });
  }, []);

  const addPass = useCallback(
    async (pass) => {
      const { id: _ignoredId, status: _ignoredStatus, qrData: _ignoredQr, ...sanitized } = pass;
      const savedPass = await apiService.applyPass(sanitized);
      setPassesState((prev) => {
        const base = prev.ownerId === activeUserId ? prev.items : [];
        return {
          ownerId: activeUserId,
          items: [savedPass, ...base.filter((p) => p.id !== savedPass.id)],
        };
      });
      return savedPass;
    },
    [activeUserId]
  );

  const issuePass = useCallback(
    async (pass) => {
      const { id: _ignoredId, qrData: _ignoredQr, ...sanitized } = pass;
      const savedPass = await apiService.issuePass(sanitized);
      setPassesState((prev) => {
        const base = prev.ownerId === activeUserId ? prev.items : [];
        return {
          ownerId: activeUserId,
          items: [savedPass, ...base.filter((p) => p.id !== savedPass.id)],
        };
      });
      return savedPass;
    },
    [activeUserId]
  );

  const approvePass = useCallback(
    async (id) => {
      const updatedPass = await apiService.approvePass(id);
      setPassesState((prev) => {
        const base = prev.ownerId === activeUserId ? prev.items : [];
        return {
          ownerId: activeUserId,
          items: base.map((pass) => (pass.id === id ? updatedPass : pass)),
        };
      });
      return updatedPass;
    },
    [activeUserId]
  );

  const rejectPass = useCallback(
    async (id, reason = "Document validation failed") => {
      const updatedPass = await apiService.rejectPass(id, reason);
      setPassesState((prev) => {
        const base = prev.ownerId === activeUserId ? prev.items : [];
        return {
          ownerId: activeUserId,
          items: base.map((pass) => (pass.id === id ? updatedPass : pass)),
        };
      });
      return updatedPass;
    },
    [activeUserId]
  );

  const removePass = useCallback(
    async (id) => {
      await apiService.deletePass(id);
      setPassesState((prev) => {
        const base = prev.ownerId === activeUserId ? prev.items : [];
        return {
          ownerId: activeUserId,
          items: base.filter((pass) => pass.id !== id),
        };
      });
    },
    [activeUserId]
  );

  const value = useMemo(
    () => ({
      routes,
      routesLoading,
      routesError,
      refreshRoutes,
      passes,
      revenue,
      isMongoConnected,
      addRoute,
      updateRoute,
      setRouteSeats,
      removeRoute,
      addPass,
      issuePass,
      approvePass,
      rejectPass,
      removePass,
    }),
    [
      routes,
      routesLoading,
      routesError,
      refreshRoutes,
      passes,
      revenue,
      isMongoConnected,
      addRoute,
      updateRoute,
      setRouteSeats,
      removeRoute,
      addPass,
      issuePass,
      approvePass,
      rejectPass,
      removePass,
    ]
  );

  return <AppDataContext.Provider value={value}>{children}</AppDataContext.Provider>;
};

export const useAppData = () => {
  const context = useContext(AppDataContext);
  if (!context) {
    throw new Error("useAppData must be used within AppDataProvider");
  }
  return context;
};
