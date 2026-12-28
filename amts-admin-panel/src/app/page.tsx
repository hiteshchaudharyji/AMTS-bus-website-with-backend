"use client";

import * as React from "react";
import Link from "next/link";
import { RefreshCw, AlertCircle, Map, Ticket, ReceiptText, Mail, BusFront, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { KpiCards, DashboardStats } from "@/components/dashboard/kpi-cards";
import { RevenueChart } from "@/components/dashboard/revenue-chart";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import {
  AuthUser,
  BusItem,
  NewsletterSubscriber,
  PassItem,
  RouteItem,
  TicketItem,
  busesApi,
  newsletterApi,
  passesApi,
  routesApi,
  ticketsApi,
  usersApi,
} from "@/lib/api";

export default function DashboardHome() {
  const [routes, setRoutes] = React.useState<RouteItem[]>([]);
  const [buses, setBuses] = React.useState<BusItem[]>([]);
  const [users, setUsers] = React.useState<AuthUser[]>([]);
  const [passes, setPasses] = React.useState<PassItem[]>([]);
  const [tickets, setTickets] = React.useState<TicketItem[]>([]);
  const [subscribers, setSubscribers] = React.useState<NewsletterSubscriber[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState("");
  const [refreshTick, setRefreshTick] = React.useState(0);

  const loadAll = () => {
    setLoading(true);
    setError("");
    setRefreshTick((n) => n + 1);
  };

  React.useEffect(() => {
    let cancelled = false;
    Promise.all([
      routesApi.getAll(),
      busesApi.getAll(),
      usersApi.getAll(),
      passesApi.getAll(),
      ticketsApi.getAll(),
      newsletterApi.getAll(),
    ])
      .then(([r, b, u, p, t, s]) => {
        if (cancelled) return;
        setRoutes(r);
        setBuses(b);
        setUsers(u);
        setPasses(p);
        setTickets(t);
        setSubscribers(s);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Failed to load dashboard data from backend."
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  const stats = React.useMemo<DashboardStats>(() => {
    const totalRevenue = tickets.reduce((sum, t) => sum + (Number(t.totalFare) || 0), 0);
    const totalSeats = routes.reduce((sum, r) => sum + (Number(r.seats) || 0), 0);
    const activeBuses = buses.filter((b) => b.status === "Active").length;
    const activePasses = passes.filter(
      (p) => p.status === "Active" || p.status === "Verified"
    ).length;
    const pendingPasses = passes.filter((p) => p.status === "Pending Verification").length;
    return {
      totalRevenue,
      routesCount: routes.length,
      totalSeats,
      activeBuses,
      busesCount: buses.length,
      usersCount: users.length,
      activePasses,
      pendingPasses,
      ticketsCount: tickets.length,
      subscribersCount: subscribers.length,
    };
  }, [routes, buses, users, passes, tickets, subscribers]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Dashboard
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400">
            Live overview of your transit system&apos;s metrics from MongoDB.
          </p>
        </div>

        <Button variant="outline" onClick={loadAll} disabled={loading}>
          <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-600 dark:text-red-400"
        >
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <KpiCards stats={stats} loading={loading} />

      <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        <Link
          href="/routes"
          className="flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 p-4 hover:border-blue-500 transition"
        >
          <Map className="h-5 w-5 text-blue-600" />
          <div>
            <p className="text-sm font-semibold">Manage Routes</p>
            <p className="text-xs text-zinc-500">Create, edit &amp; delete</p>
          </div>
        </Link>
        <Link
          href="/buses"
          className="flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 p-4 hover:border-emerald-500 transition"
        >
          <BusFront className="h-5 w-5 text-emerald-600" />
          <div>
            <p className="text-sm font-semibold">Bus Management</p>
            <p className="text-xs text-zinc-500">{stats.activeBuses} of {stats.busesCount} active</p>
          </div>
        </Link>
        <Link
          href="/passes"
          className="flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 p-4 hover:border-amber-500 transition"
        >
          <Ticket className="h-5 w-5 text-amber-500" />
          <div>
            <p className="text-sm font-semibold">Pass Approvals</p>
            <p className="text-xs text-zinc-500">{stats.pendingPasses} pending review</p>
          </div>
        </Link>
        <Link
          href="/users"
          className="flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 p-4 hover:border-violet-500 transition"
        >
          <Users className="h-5 w-5 text-violet-600" />
          <div>
            <p className="text-sm font-semibold">User Management</p>
            <p className="text-xs text-zinc-500">{stats.usersCount} registered accounts</p>
          </div>
        </Link>
        <Link
          href="/tickets"
          className="flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 p-4 hover:border-rose-500 transition"
        >
          <ReceiptText className="h-5 w-5 text-rose-500" />
          <div>
            <p className="text-sm font-semibold">Ticket Bookings</p>
            <p className="text-xs text-zinc-500">{stats.ticketsCount} confirmed</p>
          </div>
        </Link>
        <Link
          href="/newsletter"
          className="flex items-center gap-3 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-900/60 p-4 hover:border-cyan-500 transition"
        >
          <Mail className="h-5 w-5 text-cyan-500" />
          <div>
            <p className="text-sm font-semibold">Newsletter</p>
            <p className="text-xs text-zinc-500">{stats.subscribersCount} subscribers</p>
          </div>
        </Link>
      </div>

      <div className="grid gap-4 grid-cols-1 lg:grid-cols-7">
        <div className="lg:col-span-4">
          <RevenueChart tickets={tickets} loading={loading} />
        </div>
        <div className="lg:col-span-3">
          <RecentActivity
            passes={passes}
            tickets={tickets}
            subscribers={subscribers}
            loading={loading}
          />
        </div>
      </div>
    </div>
  );
}
