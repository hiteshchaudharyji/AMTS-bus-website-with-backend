"use client";

import * as React from "react";
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  MapPin,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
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
import { RouteItem, RoutePayload, StationItem, routesApi } from "@/lib/api";

interface RouteFormState {
  code: string;
  from: string;
  to: string;
  type: string;
  start: string;
  end: string;
  firstBus: string;
  lastBus: string;
  headwayMinutes: string;
  distance: string;
  seats: string;
  fare: string;
  frequency: string;
}

const EMPTY_FORM: RouteFormState = {
  code: "",
  from: "",
  to: "",
  type: "Regular",
  start: "06:00",
  end: "07:00",
  firstBus: "06:00",
  lastBus: "22:00",
  headwayMinutes: "15",
  distance: "10",
  seats: "40",
  fare: "20",
  frequency: "Every 15 min",
};

export default function RoutesPage() {
  const [routes, setRoutes] = React.useState<RouteItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [search, setSearch] = React.useState("");
  const [feedback, setFeedback] = React.useState<{ type: "error" | "success"; text: string } | null>(
    null
  );

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingRoute, setEditingRoute] = React.useState<RouteItem | null>(null);
  const [form, setForm] = React.useState<RouteFormState>(EMPTY_FORM);
  const [stations, setStations] = React.useState<StationItem[]>([]);
  const [saving, setSaving] = React.useState(false);

  const [deleteTarget, setDeleteTarget] = React.useState<RouteItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const loadRoutes = () => {
    setLoading(true);
    setRefreshTick((n) => n + 1);
  };

  React.useEffect(() => {
    let cancelled = false;
    routesApi
      .getAll()
      .then((data) => {
        if (!cancelled) setRoutes(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setFeedback({
            type: "error",
            text: err instanceof Error ? err.message : "Failed to load routes.",
          });
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  const openCreate = () => {
    setEditingRoute(null);
    setForm(EMPTY_FORM);
    setStations([]);
    setDialogOpen(true);
  };

  const openEdit = (route: RouteItem) => {
    setEditingRoute(route);
    setForm({
      code: route.code || "",
      from: route.from || "",
      to: route.to || "",
      type: route.type || "Regular",
      start: route.start || "06:00",
      end: route.end || "07:00",
      firstBus: route.firstBus || route.start || "06:00",
      lastBus: route.lastBus || "22:00",
      headwayMinutes: String(route.headwayMinutes ?? 15),
      distance: String(route.distance ?? 10),
      seats: String(route.seats ?? 40),
      fare: String(route.fare ?? 20),
      frequency: route.frequency || "Every 15 min",
    });
    setStations(route.stations ? route.stations.map((s) => ({ ...s })) : []);
    setDialogOpen(true);
  };

  const addStationRow = () => {
    setStations((prev) => [
      ...prev,
      {
        id: `S-${Date.now()}-${prev.length + 1}`,
        name: "",
        time: form.start,
        distance: "0 km",
        lat: 23.0225,
        lng: 72.5714,
        platform: "P-1",
        fareFromStart: 0,
      },
    ]);
  };

  const updateStation = (index: number, key: keyof StationItem, value: string | number) => {
    setStations((prev) => prev.map((s, i) => (i === index ? { ...s, [key]: value } : s)));
  };

  const removeStation = (index: number) => {
    setStations((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSave = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const code = form.code.trim();
    const from = form.from.trim();
    const to = form.to.trim();

    if (!code || !from || !to) {
      setFeedback({ type: "error", text: "Route code, origin, and destination are required." });
      return;
    }

    const cleanedStations = stations
      .filter((s) => s.name.trim().length > 0)
      .map((s, i) => ({
        ...s,
        id: s.id || `S-${code}-${i + 1}`,
        name: s.name.trim(),
        lat: Number(s.lat) || 23.0225,
        lng: Number(s.lng) || 72.5714,
        fareFromStart: Number(s.fareFromStart) || 0,
      }));

    const headway = Math.max(1, Number.parseInt(form.headwayMinutes, 10) || 15);
    const payload: RoutePayload = {
      code,
      from,
      to,
      title: `${from} → ${to}`,
      type: form.type,
      start: form.start,
      end: form.end,
      duration: `${form.start} - ${form.end}`,
      firstBus: form.firstBus || form.start,
      lastBus: form.lastBus || "22:00",
      headwayMinutes: headway,
      distance: Math.max(0.1, Number(form.distance) || 10),
      seats: Math.max(0, Number.parseInt(form.seats, 10) || 0),
      fare: Math.max(0, Number(form.fare) || 0),
      frequency: form.frequency.trim() || `Every ${headway} min`,
      stations:
        cleanedStations.length >= 2
          ? cleanedStations
          : [
              {
                id: `S-${code}-1`,
                name: from,
                time: form.start,
                distance: "0 km",
                lat: 23.0225,
                lng: 72.5714,
                platform: "P-1",
                fareFromStart: 0,
              },
              {
                id: `S-${code}-2`,
                name: to,
                time: form.end,
                distance: `${Number(form.distance) || 10} km`,
                lat: 23.077,
                lng: 72.626,
                platform: "P-2",
                fareFromStart: Number(form.fare) || 0,
              },
            ],
    };

    setSaving(true);
    setFeedback(null);
    try {
      if (editingRoute) {
        const updated = await routesApi.update(editingRoute.id, payload);
        setRoutes((prev) => prev.map((r) => (r.id === editingRoute.id ? updated : r)));
        setFeedback({ type: "success", text: `Route ${updated.code} updated.` });
      } else {
        const created = await routesApi.create(payload);
        setRoutes((prev) => [...prev, created]);
        setFeedback({ type: "success", text: `Route ${created.code} created.` });
      }
      setDialogOpen(false);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save route.",
      });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await routesApi.remove(deleteTarget.id);
      setRoutes((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setFeedback({ type: "success", text: `Route ${deleteTarget.code} deleted.` });
      setDeleteTarget(null);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete route.",
      });
    } finally {
      setDeleting(false);
    }
  };

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = routes.filter(
      (r) =>
        (r.code || "").toLowerCase().includes(q) ||
        (r.from || "").toLowerCase().includes(q) ||
        (r.to || "").toLowerCase().includes(q) ||
        (r.type || "").toLowerCase().includes(q)
    );
    return list.sort((a, b) =>
      String(a.code || "").localeCompare(String(b.code || ""), undefined, { numeric: true })
    );
  }, [routes, search]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Route Management
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400">
            Create, edit, and delete live AMTS routes stored in MongoDB.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={loadRoutes} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button onClick={openCreate} className="bg-blue-600 hover:bg-blue-700 text-white">
            <Plus className="mr-2 h-4 w-4" />
            Add Route
          </Button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.type === "error" ? "alert" : "status"}
          className={`flex items-center justify-between gap-3 rounded-lg border p-3 text-sm ${
            feedback.type === "error"
              ? "border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400"
              : "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "error" ? (
              <AlertCircle className="h-4 w-4 shrink-0" />
            ) : (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              placeholder="Search code, origin, destination…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <span className="text-xs font-medium text-zinc-500">
            {filtered.length} route{filtered.length === 1 ? "" : "s"}
          </span>
        </div>

        <Table>
          <TableHeader className="bg-zinc-50 dark:bg-zinc-950/60">
            <TableRow>
              <TableHead>Code</TableHead>
              <TableHead>Route</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Timing</TableHead>
              <TableHead>Distance</TableHead>
              <TableHead>Seats</TableHead>
              <TableHead>Fare</TableHead>
              <TableHead>Stops</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center text-zinc-500">
                  Loading routes…
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="h-24 text-center text-zinc-500">
                  No routes found in MongoDB. Click &ldquo;Add Route&rdquo; to create your first route.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((route) => (
                <TableRow key={route.id}>
                  <TableCell className="font-mono font-bold text-blue-600 dark:text-blue-400">
                    {route.code}
                  </TableCell>
                  <TableCell className="font-medium">
                    {route.from} → {route.to}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{route.type}</Badge>
                  </TableCell>
                  <TableCell className="font-mono text-xs">
                    {route.firstBus && route.lastBus ? (
                      <div>
                        <div>{route.firstBus} – {route.lastBus}</div>
                        <div className="text-[10px] text-zinc-500">
                          Every {route.headwayMinutes ?? 15} min
                        </div>
                      </div>
                    ) : (
                      route.duration || "—"
                    )}
                  </TableCell>
                  <TableCell>{route.distance} km</TableCell>
                  <TableCell>{route.seats}</TableCell>
                  <TableCell className="font-semibold text-emerald-600 dark:text-emerald-400">
                    ₹{route.fare}
                  </TableCell>
                  <TableCell>{route.stations?.length || 0}</TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEdit(route)}
                        aria-label={`Edit route ${route.code}`}
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDeleteTarget(route)}
                        className="text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/30"
                        aria-label={`Delete route ${route.code}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Create / Edit Route Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingRoute ? `Edit Route ${editingRoute.code}` : "Create New Route"}</DialogTitle>
            <DialogDescription>
              Configure schedule, fare, seats, and intermediate stops.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="route-code">Route Code *</Label>
                <Input
                  id="route-code"
                  required
                  value={form.code}
                  onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                  placeholder="101"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="route-type">Type</Label>
                <select
                  id="route-type"
                  value={form.type}
                  onChange={(e) => setForm((f) => ({ ...f, type: e.target.value }))}
                  className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none dark:bg-zinc-900"
                >
                  <option value="Regular">Regular</option>
                  <option value="Electric">Electric</option>
                  <option value="Express">Express</option>
                  <option value="Mini">Mini</option>
                  <option value="AC">AC</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="route-frequency">Frequency</Label>
                <Input
                  id="route-frequency"
                  value={form.frequency}
                  onChange={(e) => setForm((f) => ({ ...f, frequency: e.target.value }))}
                  placeholder="Every 15 min"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="route-from">Origin (From) *</Label>
                <Input
                  id="route-from"
                  required
                  value={form.from}
                  onChange={(e) => setForm((f) => ({ ...f, from: e.target.value }))}
                  placeholder="Central Railway Station"
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="route-to">Destination (To) *</Label>
                <Input
                  id="route-to"
                  required
                  value={form.to}
                  onChange={(e) => setForm((f) => ({ ...f, to: e.target.value }))}
                  placeholder="SVPI Airport"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div className="space-y-1">
                <Label htmlFor="route-start">Start</Label>
                <Input
                  id="route-start"
                  type="time"
                  value={form.start}
                  onChange={(e) => setForm((f) => ({ ...f, start: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="route-end">End</Label>
                <Input
                  id="route-end"
                  type="time"
                  value={form.end}
                  onChange={(e) => setForm((f) => ({ ...f, end: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="route-distance">Distance (km)</Label>
                <Input
                  id="route-distance"
                  type="number"
                  step="0.1"
                  min={0.1}
                  value={form.distance}
                  onChange={(e) => setForm((f) => ({ ...f, distance: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="route-seats">Seats</Label>
                <Input
                  id="route-seats"
                  type="number"
                  min={0}
                  max={120}
                  value={form.seats}
                  onChange={(e) => setForm((f) => ({ ...f, seats: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="route-fare">Fare (₹)</Label>
                <Input
                  id="route-fare"
                  type="number"
                  min={0}
                  value={form.fare}
                  onChange={(e) => setForm((f) => ({ ...f, fare: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="space-y-1">
                <Label htmlFor="route-first-bus">First Bus</Label>
                <Input
                  id="route-first-bus"
                  type="time"
                  value={form.firstBus}
                  onChange={(e) => setForm((f) => ({ ...f, firstBus: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="route-last-bus">Last Bus</Label>
                <Input
                  id="route-last-bus"
                  type="time"
                  value={form.lastBus}
                  onChange={(e) => setForm((f) => ({ ...f, lastBus: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="route-headway">Headway (min)</Label>
                <Input
                  id="route-headway"
                  type="number"
                  min={1}
                  max={120}
                  value={form.headwayMinutes}
                  onChange={(e) => setForm((f) => ({ ...f, headwayMinutes: e.target.value }))}
                />
              </div>
            </div>

            <div className="space-y-2 border-t border-zinc-200 dark:border-zinc-800 pt-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-blue-600" />
                  Intermediate Stations (optional)
                </span>
                <Button type="button" variant="outline" size="sm" onClick={addStationRow}>
                  <Plus className="mr-1 h-3.5 w-3.5" /> Add Stop
                </Button>
              </div>
              {stations.length === 0 ? (
                <p className="text-xs text-zinc-500">
                  Leave empty to auto-generate Origin &amp; Destination stops.
                </p>
              ) : (
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {stations.map((st, idx) => (
                    <div
                      key={st.id || idx}
                      className="grid grid-cols-1 sm:grid-cols-[2fr_1fr_1fr_1fr_auto] gap-2 items-center rounded-lg border border-zinc-200 dark:border-zinc-800 p-2"
                    >
                      <Input
                        placeholder="Station name"
                        value={st.name}
                        onChange={(e) => updateStation(idx, "name", e.target.value)}
                      />
                      <Input
                        placeholder="Time"
                        value={st.time || ""}
                        onChange={(e) => updateStation(idx, "time", e.target.value)}
                      />
                      <Input
                        placeholder="Lat"
                        type="number"
                        step="0.0001"
                        value={st.lat ?? 23.0225}
                        onChange={(e) => updateStation(idx, "lat", Number(e.target.value))}
                      />
                      <Input
                        placeholder="Lng"
                        type="number"
                        step="0.0001"
                        value={st.lng ?? 72.5714}
                        onChange={(e) => updateStation(idx, "lng", Number(e.target.value))}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => removeStation(idx)}
                        className="text-red-500"
                        aria-label={`Remove stop ${idx + 1}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={saving} className="bg-blue-600 hover:bg-blue-700 text-white">
                {saving ? "Saving…" : editingRoute ? "Update Route" : "Create Route"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Route {deleteTarget?.code}?</DialogTitle>
            <DialogDescription>
              This permanently removes {deleteTarget?.from} → {deleteTarget?.to} from MongoDB.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleting}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {deleting ? "Deleting…" : "Delete Route"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
