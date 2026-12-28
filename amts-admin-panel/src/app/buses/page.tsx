"use client";

import * as React from "react";
import { Plus, Search, RefreshCw, AlertCircle, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BusTable } from "@/components/buses/bus-table";
import { BusForm } from "@/components/buses/bus-form";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BusItem, BusPayload, busesApi } from "@/lib/api";

export default function BusesPage() {
  const [buses, setBuses] = React.useState<BusItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [search, setSearch] = React.useState("");
  const [statusFilter, setStatusFilter] = React.useState("All");
  const [feedback, setFeedback] = React.useState<{ type: "error" | "success"; text: string } | null>(
    null
  );

  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingBus, setEditingBus] = React.useState<BusItem | null>(null);
  const [deleteTarget, setDeleteTarget] = React.useState<BusItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);

  const refresh = () => {
    setLoading(true);
    setRefreshTick((n) => n + 1);
  };

  React.useEffect(() => {
    let cancelled = false;
    busesApi
      .getAll()
      .then((data) => {
        if (!cancelled) setBuses(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setFeedback({
            type: "error",
            text: err instanceof Error ? err.message : "Failed to load buses.",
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

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return buses.filter((b) => {
      if (statusFilter !== "All" && b.status !== statusFilter) return false;
      if (!q) return true;
      return (
        b.registrationNumber.toLowerCase().includes(q) ||
        b.depot.toLowerCase().includes(q) ||
        (b.assignedRouteCode || "").toLowerCase().includes(q) ||
        b.type.toLowerCase().includes(q)
      );
    });
  }, [buses, search, statusFilter]);

  const handleSave = async (payload: BusPayload) => {
    setFeedback(null);
    try {
      if (editingBus) {
        const updated = await busesApi.update(editingBus.id, payload);
        setBuses((prev) => prev.map((b) => (b.id === editingBus.id ? updated : b)));
        setFeedback({ type: "success", text: `Updated bus ${updated.registrationNumber}.` });
      } else {
        const created = await busesApi.create(payload);
        setBuses((prev) => [created, ...prev]);
        setFeedback({ type: "success", text: `Registered bus ${created.registrationNumber}.` });
      }
      setDialogOpen(false);
      setEditingBus(null);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to save bus.",
      });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    setFeedback(null);
    try {
      await busesApi.remove(deleteTarget.id);
      setBuses((prev) => prev.filter((b) => b.id !== deleteTarget.id));
      setFeedback({ type: "success", text: `Deleted bus ${deleteTarget.registrationNumber}.` });
      setDeleteTarget(null);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete bus.",
      });
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Bus Management
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400">
            Manage fleet vehicles, depots, route assignments, and operational status in MongoDB.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={refresh} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            onClick={() => {
              setEditingBus(null);
              setDialogOpen(true);
            }}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="mr-2 h-4 w-4" />
            Add New Bus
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

      <div className="bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 rounded-xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row gap-3 items-center justify-between">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              placeholder="Search registration, depot, route…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <select
              aria-label="Filter buses by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none dark:bg-zinc-900"
            >
              <option value="All">All Statuses</option>
              <option value="Active">Active</option>
              <option value="Maintenance">Maintenance</option>
              <option value="Inactive">Inactive</option>
            </select>
            <span className="text-xs font-medium text-zinc-500 whitespace-nowrap">
              {filtered.length} bus{filtered.length === 1 ? "" : "es"}
            </span>
          </div>
        </div>

        <BusTable
          buses={filtered}
          loading={loading}
          onEdit={(bus) => {
            setEditingBus(bus);
            setDialogOpen(true);
          }}
          onDelete={(bus) => setDeleteTarget(bus)}
        />
      </div>

      <Dialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) setEditingBus(null);
        }}
      >
        <DialogContent className="sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingBus ? `Edit Bus ${editingBus.registrationNumber}` : "Register New Bus"}
            </DialogTitle>
            <DialogDescription>
              Enter vehicle details, depot, assigned route code, and operational status.
            </DialogDescription>
          </DialogHeader>
          <BusForm
            key={editingBus?.id || "new"}
            initialBus={editingBus}
            onSave={handleSave}
            onCancel={() => {
              setDialogOpen(false);
              setEditingBus(null);
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Bus {deleteTarget?.registrationNumber}?</DialogTitle>
            <DialogDescription>
              This permanently removes the bus record from MongoDB.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              onClick={confirmDelete}
              disabled={deleting}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              {deleting ? "Deleting…" : "Delete Bus"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
