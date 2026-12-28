"use client";

import * as React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { CheckCircle2, XCircle, Clock, ReceiptText, Mail } from "lucide-react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { NewsletterSubscriber, PassItem, TicketItem } from "@/lib/api";

interface ActivityEntry {
  id: string;
  actor: string;
  action: string;
  meta: string;
  sortKey: string;
  kind: "approved" | "rejected" | "pending" | "ticket" | "newsletter";
}

function getInitials(value: string) {
  return (value || "?")
    .split(/[\s@._-]+/)
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function RecentActivity({
  passes,
  tickets,
  subscribers,
  loading,
}: {
  passes: PassItem[];
  tickets: TicketItem[];
  subscribers: NewsletterSubscriber[];
  loading: boolean;
}) {
  const entries = React.useMemo<ActivityEntry[]>(() => {
    const items: ActivityEntry[] = [];

    passes.forEach((p) => {
      items.push({
        id: `pass-${p.id}`,
        actor: p.name,
        action:
          p.status === "Pending Verification"
            ? `Pass application pending (${p.type})`
            : p.status === "Rejected"
            ? `Pass rejected (${p.type})`
            : `Pass active (${p.type})`,
        meta: p.issued || p.id,
        sortKey: p.issued || "",
        kind:
          p.status === "Pending Verification"
            ? "pending"
            : p.status === "Rejected"
            ? "rejected"
            : "approved",
      });
    });

    tickets.forEach((t) => {
      items.push({
        id: `ticket-${t.id}`,
        actor: t.ownerEmail || "Passenger",
        action: `Booked Route ${t.routeCode} (${t.passengers.length} pax · ₹${t.totalFare})`,
        meta: (t.createdAt || t.travelDate || "").slice(0, 10),
        sortKey: t.createdAt || t.travelDate || "",
        kind: "ticket",
      });
    });

    subscribers.forEach((s) => {
      items.push({
        id: `sub-${s.email}`,
        actor: s.email,
        action: "Subscribed to newsletter updates",
        meta: (s.subscribedAt || "").slice(0, 10),
        sortKey: s.subscribedAt || "",
        kind: "newsletter",
      });
    });

    return items.sort((a, b) => b.sortKey.localeCompare(a.sortKey)).slice(0, 12);
  }, [passes, tickets, subscribers]);

  return (
    <Card className="border border-zinc-200/70 dark:border-zinc-800 shadow-sm bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl h-full flex flex-col">
      <CardHeader>
        <CardTitle className="text-lg text-zinc-900 dark:text-zinc-50">Recent Activity</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 p-0">
        {loading ? (
          <p className="px-6 pb-6 text-sm text-zinc-500">Loading activity…</p>
        ) : entries.length === 0 ? (
          <div className="px-6 pb-10 text-center text-sm text-zinc-500 dark:text-zinc-400">
            No live activity recorded yet.
          </div>
        ) : (
          <ScrollArea className="h-[300px] w-full px-6 pb-6">
            <div className="flex flex-col gap-5">
              {entries.map((entry) => (
                <div key={entry.id} className="flex items-start gap-3">
                  <div className="relative">
                    <Avatar className="h-9 w-9 border border-zinc-200 dark:border-zinc-800">
                      <AvatarFallback className="bg-zinc-100 dark:bg-zinc-800 text-xs text-zinc-600 dark:text-zinc-300">
                        {getInitials(entry.actor)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="absolute -bottom-1 -right-1 rounded-full bg-white dark:bg-zinc-950 p-0.5">
                      {entry.kind === "approved" && <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />}
                      {entry.kind === "rejected" && <XCircle className="h-3.5 w-3.5 text-red-500" />}
                      {entry.kind === "pending" && <Clock className="h-3.5 w-3.5 text-amber-500" />}
                      {entry.kind === "ticket" && <ReceiptText className="h-3.5 w-3.5 text-blue-500" />}
                      {entry.kind === "newsletter" && <Mail className="h-3.5 w-3.5 text-cyan-500" />}
                    </div>
                  </div>
                  <div className="flex flex-col flex-1 min-w-0 space-y-0.5">
                    <p className="text-sm font-medium leading-tight text-zinc-900 dark:text-zinc-100 truncate">
                      {entry.actor}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400">{entry.action}</p>
                  </div>
                  <div className="text-[11px] text-zinc-400 dark:text-zinc-500 whitespace-nowrap font-mono">
                    {entry.meta}
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  );
}
