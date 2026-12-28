"use client";

import * as React from "react";
import { Search, RefreshCw, AlertCircle, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { TicketItem, ticketsApi } from "@/lib/api";

export default function TicketsPage() {
  const [tickets, setTickets] = React.useState<TicketItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [search, setSearch] = React.useState("");
  const [dateFilter, setDateFilter] = React.useState("");
  const [error, setError] = React.useState("");
  const [selected, setSelected] = React.useState<TicketItem | null>(null);

  const loadTickets = () => {
    setLoading(true);
    setError("");
    setRefreshTick((n) => n + 1);
  };

  React.useEffect(() => {
    let cancelled = false;
    ticketsApi
      .getAll()
      .then((data) => {
        if (!cancelled) setTickets(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load tickets.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets
      .filter((t) => {
        if (dateFilter && t.travelDate !== dateFilter) return false;
        if (!q) return true;
        return (
          t.id.toLowerCase().includes(q) ||
          (t.ownerEmail || "").toLowerCase().includes(q) ||
          (t.routeCode || "").toLowerCase().includes(q) ||
          (t.from || "").toLowerCase().includes(q) ||
          (t.to || "").toLowerCase().includes(q) ||
          t.passengers.some((p) => p.name.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => (b.createdAt || b.travelDate).localeCompare(a.createdAt || a.travelDate));
  }, [tickets, search, dateFilter]);

  const totalRevenue = filtered.reduce((sum, t) => sum + (Number(t.totalFare) || 0), 0);
  const totalPassengers = filtered.reduce((sum, t) => sum + t.passengers.length, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Ticket Bookings
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400">
            All confirmed passenger tickets stored in MongoDB.
          </p>
        </div>

        <Button variant="outline" onClick={loadTickets} disabled={loading}>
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

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-zinc-500">Bookings Shown</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{filtered.length}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-zinc-500">Passengers</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold">{totalPassengers}</CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-zinc-500">Revenue</CardTitle>
          </CardHeader>
          <CardContent className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            ₹{totalRevenue.toLocaleString("en-IN")}
          </CardContent>
        </Card>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              placeholder="Search ticket ID, email, route, passenger…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <Input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="sm:w-48"
            aria-label="Filter by travel date"
          />
          {dateFilter && (
            <Button variant="outline" size="sm" onClick={() => setDateFilter("")}>
              Clear Date
            </Button>
          )}
        </div>

        <Table>
          <TableHeader className="bg-zinc-50 dark:bg-zinc-950/60">
            <TableRow>
              <TableHead>Ticket ID</TableHead>
              <TableHead>Route</TableHead>
              <TableHead>Booked By</TableHead>
              <TableHead>Travel Date</TableHead>
              <TableHead>Passengers</TableHead>
              <TableHead>Total Fare</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Details</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center text-zinc-500">
                  Loading tickets…
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="h-24 text-center text-zinc-500">
                  No ticket bookings found.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-mono text-xs font-bold">{t.id}</TableCell>
                  <TableCell>
                    <div className="font-medium">Route {t.routeCode}</div>
                    <div className="text-xs text-zinc-500">
                      {t.from} → {t.to}
                    </div>
                  </TableCell>
                  <TableCell className="text-xs">{t.ownerEmail || "—"}</TableCell>
                  <TableCell className="font-mono text-xs">{t.travelDate}</TableCell>
                  <TableCell>{t.passengers.length}</TableCell>
                  <TableCell className="font-semibold text-emerald-600 dark:text-emerald-400">
                    ₹{t.totalFare}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="outline"
                      className="border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                    >
                      {t.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => setSelected(t)}
                      aria-label={`View ticket ${t.id}`}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Ticket {selected?.id}</DialogTitle>
            <DialogDescription>
              Route {selected?.routeCode}: {selected?.from} → {selected?.to} · {selected?.travelDate}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {selected?.passengers.map((p, idx) => (
              <div
                key={`${p.seatNumber}-${idx}`}
                className="flex items-center justify-between rounded-lg border border-zinc-200 dark:border-zinc-800 p-3 text-sm"
              >
                <div>
                  <p className="font-semibold">{p.name}</p>
                  <p className="text-xs text-zinc-500">
                    Age {p.age} · {p.seatType}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono font-bold text-xs">Seat {p.seatNumber}</p>
                  <p className="text-emerald-600 dark:text-emerald-400 font-semibold">₹{p.fare}</p>
                </div>
              </div>
            ))}
            <div className="flex justify-between pt-2 text-base font-bold">
              <span>Total Paid</span>
              <span>₹{selected?.totalFare}</span>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
