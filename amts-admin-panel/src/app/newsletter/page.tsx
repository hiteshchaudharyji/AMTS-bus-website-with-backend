"use client";

import * as React from "react";
import { Search, RefreshCw, Download, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { NewsletterSubscriber, newsletterApi } from "@/lib/api";

export default function NewsletterPage() {
  const [subscribers, setSubscribers] = React.useState<NewsletterSubscriber[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [refreshTick, setRefreshTick] = React.useState(0);
  const [search, setSearch] = React.useState("");
  const [error, setError] = React.useState("");

  const loadSubscribers = () => {
    setLoading(true);
    setError("");
    setRefreshTick((n) => n + 1);
  };

  React.useEffect(() => {
    let cancelled = false;
    newsletterApi
      .getAll()
      .then((data) => {
        if (!cancelled) setSubscribers(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : "Failed to load subscribers.");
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
    return subscribers
      .filter((s) => s.email.toLowerCase().includes(q))
      .sort((a, b) => (b.subscribedAt || "").localeCompare(a.subscribedAt || ""));
  }, [subscribers, search]);

  const exportCsv = () => {
    const rows = [
      ["email", "subscribedAt"],
      ...filtered.map((s) => [s.email, s.subscribedAt || ""]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "amts-newsletter-subscribers.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-900 dark:text-zinc-50">
            Newsletter Subscribers
          </h1>
          <p className="text-zinc-500 dark:text-zinc-400">
            Real email subscriptions collected from the passenger website footer.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={loadSubscribers} disabled={loading}>
            <RefreshCw className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
          <Button
            onClick={exportCsv}
            disabled={filtered.length === 0}
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
        </div>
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

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-zinc-200 dark:border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-zinc-400" />
            <Input
              placeholder="Search subscriber email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <span className="text-xs font-medium text-zinc-500">
            {filtered.length} subscriber{filtered.length === 1 ? "" : "s"}
          </span>
        </div>

        <Table>
          <TableHeader className="bg-zinc-50 dark:bg-zinc-950/60">
            <TableRow>
              <TableHead>#</TableHead>
              <TableHead>Email Address</TableHead>
              <TableHead>Subscribed At</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={3} className="h-24 text-center text-zinc-500">
                  Loading subscribers…
                </TableCell>
              </TableRow>
            ) : filtered.length === 0 ? (
              <TableRow>
                <TableCell colSpan={3} className="h-24 text-center text-zinc-500">
                  No newsletter subscribers yet.
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((s, idx) => (
                <TableRow key={s.email}>
                  <TableCell className="text-zinc-500">{idx + 1}</TableCell>
                  <TableCell className="font-medium">{s.email}</TableCell>
                  <TableCell className="font-mono text-xs text-zinc-500">
                    {s.subscribedAt ? s.subscribedAt.replace("T", " ").slice(0, 19) : "—"}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
