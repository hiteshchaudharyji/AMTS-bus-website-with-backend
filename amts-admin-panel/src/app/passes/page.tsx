"use client";

import * as React from "react";
import {
  CheckCircle2,
  XCircle,
  Eye,
  Trash2,
  Plus,
  RefreshCw,
  Search,
  AlertCircle,
  FileText,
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
import { PassItem, passesApi } from "@/lib/api";

type PassTab = "pending" | "active" | "rejected" | "all";

export default function PassesPage() {
  const [passes, setPasses] = React.useState<PassItem[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [tab, setTab] = React.useState<PassTab>("pending");
  const [search, setSearch] = React.useState("");
  const [feedback, setFeedback] = React.useState<{ type: "error" | "success"; text: string } | null>(
    null
  );

  const [previewPass, setPreviewPass] = React.useState<PassItem | null>(null);
  const [rejectTarget, setRejectTarget] = React.useState<PassItem | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");
  const [deleteTarget, setDeleteTarget] = React.useState<PassItem | null>(null);
  const [issueOpen, setIssueOpen] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  const [issueForm, setIssueForm] = React.useState({
    name: "",
    email: "",
    phone: "",
    type: "Monthly Student",
    zone: "All Zones",
  });

  const loadPasses = () => {
    setLoading(true);
    setRefreshTick((n) => n + 1);
  };

  React.useEffect(() => {
    let cancelled = false;
    passesApi
      .getAll()
      .then((data) => {
        if (!cancelled) setPasses(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setFeedback({
            type: "error",
            text: err instanceof Error ? err.message : "Failed to load passes.",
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

  const counts = React.useMemo(
    () => ({
      pending: passes.filter((p) => p.status === "Pending Verification").length,
      active: passes.filter((p) => p.status === "Active" || p.status === "Verified").length,
      rejected: passes.filter((p) => p.status === "Rejected").length,
      all: passes.length,
    }),
    [passes]
  );

  const filtered = React.useMemo(() => {
    const q = search.trim().toLowerCase();
    return passes.filter((p) => {
      if (tab === "pending" && p.status !== "Pending Verification") return false;
      if (tab === "active" && p.status !== "Active" && p.status !== "Verified") return false;
      if (tab === "rejected" && p.status !== "Rejected") return false;
      if (!q) return true;
      return (
        (p.id || "").toLowerCase().includes(q) ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.email || "").toLowerCase().includes(q) ||
        (p.type || "").toLowerCase().includes(q)
      );
    });
  }, [passes, tab, search]);

  const handleApprove = async (pass: PassItem) => {
    setBusyId(pass.id);
    setFeedback(null);
    try {
      const updated = await passesApi.approve(pass.id);
      setPasses((prev) => prev.map((p) => (p.id === pass.id ? updated : p)));
      setPreviewPass(null);
      setFeedback({ type: "success", text: `Pass ${pass.id} approved and activated.` });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to approve pass.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleReject = async () => {
    if (!rejectTarget) return;
    setBusyId(rejectTarget.id);
    setFeedback(null);
    try {
      const reason = rejectReason.trim() || "Document proof failed verification.";
      const updated = await passesApi.reject(rejectTarget.id, reason);
      setPasses((prev) => prev.map((p) => (p.id === rejectTarget.id ? updated : p)));
      setRejectTarget(null);
      setRejectReason("");
      setPreviewPass(null);
      setFeedback({ type: "success", text: `Pass ${updated.id} rejected.` });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to reject pass.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setFeedback(null);
    try {
      await passesApi.remove(deleteTarget.id);
      setPasses((prev) => prev.filter((p) => p.id !== deleteTarget.id));
      setFeedback({ type: "success", text: `Pass ${deleteTarget.id} deleted.` });
      setDeleteTarget(null);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to delete pass.",
      });
    } finally {
      setBusyId(null);
    }
  };

  const handleIssue = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!issueForm.name.trim()) {
      setFeedback({ type: "error", text: "Holder name is required." });
      return;
    }
    setBusyId("issue");
    setFeedback(null);
    try {
      const created = await passesApi.issue({
        name: issueForm.name.trim(),
        email: issueForm.email.trim(),
        phone: issueForm.phone.trim(),
        type: issueForm.type,
        zone: issueForm.zone,
        status: "Active",
      });
      setPasses((prev) => [created, ...prev]);
      setIssueOpen(false);
      setIssueForm({ name: "", email: "", phone: "", type: "Monthly Student", zone: "All Zones" });
      setFeedback({ type: "success", text: `Issued direct pass ${created.id}.` });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err instanceof Error ? err.message : "Failed to issue pass.",
      });
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Pass Management
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400">
            Review uploaded identity proofs, approve or reject applications, and issue direct passes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={loadPasses} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            onClick={() => setIssueOpen(true)}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="mr-2 h-4 w-4" />
            Issue Direct Pass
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

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: "pending", label: `Pending (${counts.pending})` },
            { id: "active", label: `Active (${counts.active})` },
            { id: "rejected", label: `Rejected (${counts.rejected})` },
            { id: "all", label: `All (${counts.all})` },
          ] as { id: PassTab; label: string }[]
        ).map((item) => (
          <Button
            key={item.id}
            variant={tab === item.id ? "default" : "outline"}
            size="sm"
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </Button>
        ))}
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              placeholder="Search ID, name, email, category…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        <Table>
          <TableHeader className="bg-zinc-50 dark:bg-zinc-950/60">
            <TableRow>
              <TableHead>Pass ID</TableHead>
              <TableHead>Applicant</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Zone</TableHead>
              <TableHead>Expiry</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-zinc-500">
                  Loading passes…
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-zinc-500">
                  No passes match this view.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((p) => {
                const isPending = p.status === "Pending Verification";
                return (
                  <TableRow key={p.id}>
                    <TableCell className="font-mono text-xs font-bold">{p.id}</TableCell>
                    <TableCell>
                      <div className="font-medium">{p.name}</div>
                      <div className="text-xs text-zinc-500">{p.email || "—"}</div>
                    </TableCell>
                    <TableCell>{p.type}</TableCell>
                    <TableCell>{p.zone || "All Zones"}</TableCell>
                    <TableCell className="font-mono text-xs">{p.expiry || "—"}</TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className={
                          isPending
                            ? "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                            : p.status === "Rejected"
                            ? "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
                            : "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        }
                      >
                        {p.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1">
                        {p.documentUrl && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => setPreviewPass(p)}
                            aria-label={`Inspect document for ${p.name}`}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        )}
                        {isPending && (
                          <>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={busyId === p.id}
                              onClick={() => handleApprove(p)}
                              className="text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
                              aria-label={`Approve pass ${p.id}`}
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              disabled={busyId === p.id}
                              onClick={() => {
                                setRejectTarget(p);
                                setRejectReason("");
                              }}
                              className="text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/30"
                              aria-label={`Reject pass ${p.id}`}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                        <Button
                          variant="ghost"
                          size="icon"
                          disabled={busyId === p.id}
                          onClick={() => setDeleteTarget(p)}
                          className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                          aria-label={`Delete pass ${p.id}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      {/* Document Inspection Dialog */}
      <Dialog open={Boolean(previewPass)} onOpenChange={(open) => !open && setPreviewPass(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Document Proof — {previewPass?.name}</DialogTitle>
            <DialogDescription>
              {previewPass?.id} · {previewPass?.documentType || "Uploaded Proof"}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 p-4 flex items-center justify-center min-h-[200px]">
            {previewPass?.documentUrl?.startsWith("data:application/pdf") ? (
              <a
                href={previewPass.documentUrl}
                download={previewPass.documentName || "document.pdf"}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700"
              >
                <FileText className="h-4 w-4" />
                Download PDF ({previewPass.documentName || "document.pdf"})
              </a>
            ) : previewPass?.documentUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewPass.documentUrl}
                alt={`Proof document for ${previewPass.name}`}
                className="max-h-72 rounded-lg object-contain"
              />
            ) : (
              <p className="text-xs text-zinc-500">No document attached.</p>
            )}
          </div>
          {previewPass?.status === "Pending Verification" && (
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setRejectTarget(previewPass);
                  setRejectReason("");
                }}
                className="text-red-600 border-red-500/30"
              >
                Reject
              </Button>
              <Button
                onClick={() => handleApprove(previewPass)}
                disabled={busyId === previewPass.id}
                className="bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Approve Pass
              </Button>
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Reason Dialog */}
      <Dialog open={Boolean(rejectTarget)} onOpenChange={(open) => !open && setRejectTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject Pass {rejectTarget?.id}</DialogTitle>
            <DialogDescription>Provide a short reason for {rejectTarget?.name}.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="reject-reason">Reason</Label>
            <Input
              id="reject-reason"
              placeholder="e.g. Document image is unreadable"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleReject}
              disabled={busyId === rejectTarget?.id}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Confirm Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Pass {deleteTarget?.id}?</DialogTitle>
            <DialogDescription>
              This permanently removes {deleteTarget?.name}&apos;s pass record from MongoDB.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              onClick={handleDelete}
              disabled={busyId === deleteTarget?.id}
              className="bg-red-600 text-white hover:bg-red-700"
            >
              Delete Pass
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Issue Direct Pass Dialog */}
      <Dialog open={issueOpen} onOpenChange={setIssueOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Issue Direct Pass</DialogTitle>
            <DialogDescription>
              Directly create an Active pass record. Expiry and fare are assigned by the backend.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleIssue} className="space-y-3">
            <div className="space-y-1">
              <Label htmlFor="issue-name">Holder Name *</Label>
              <Input
                id="issue-name"
                required
                value={issueForm.name}
                onChange={(e) => setIssueForm((f) => ({ ...f, name: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="issue-email">Email</Label>
                <Input
                  id="issue-email"
                  type="email"
                  value={issueForm.email}
                  onChange={(e) => setIssueForm((f) => ({ ...f, email: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label htmlFor="issue-phone">Phone</Label>
                <Input
                  id="issue-phone"
                  value={issueForm.phone}
                  onChange={(e) => setIssueForm((f) => ({ ...f, phone: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label htmlFor="issue-type">Category</Label>
                <select
                  id="issue-type"
                  value={issueForm.type}
                  onChange={(e) => setIssueForm((f) => ({ ...f, type: e.target.value }))}
                  className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none dark:bg-zinc-900"
                >
                  <option value="Monthly Student">Monthly Student</option>
                  <option value="Monthly Senior Citizen">Monthly Senior Citizen</option>
                  <option value="Quarterly Commuter">Quarterly Commuter</option>
                  <option value="Annual All-Zone Pass">Annual All-Zone Pass</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="issue-zone">Zone</Label>
                <select
                  id="issue-zone"
                  value={issueForm.zone}
                  onChange={(e) => setIssueForm((f) => ({ ...f, zone: e.target.value }))}
                  className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none dark:bg-zinc-900"
                >
                  <option value="All Zones">All Zones</option>
                  <option value="Central Zone">Central Zone</option>
                  <option value="West Zone">West Zone</option>
                  <option value="East Zone">East Zone</option>
                </select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIssueOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={busyId === "issue"}
                className="bg-blue-600 text-white hover:bg-blue-700"
              >
                {busyId === "issue" ? "Issuing…" : "Issue Pass"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
