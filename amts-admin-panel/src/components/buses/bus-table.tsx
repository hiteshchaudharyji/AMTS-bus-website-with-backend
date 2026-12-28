"use client";

import * as React from "react";
import { Pencil, Trash2 } from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BusItem } from "@/lib/api";

export function BusTable({
  buses,
  loading,
  onEdit,
  onDelete,
}: {
  buses: BusItem[];
  loading: boolean;
  onEdit: (bus: BusItem) => void;
  onDelete: (bus: BusItem) => void;
}) {
  return (
    <Table>
      <TableHeader className="bg-zinc-50 dark:bg-zinc-950/60">
        <TableRow>
          <TableHead>Registration No.</TableHead>
          <TableHead>Type</TableHead>
          <TableHead>Capacity</TableHead>
          <TableHead>Depot</TableHead>
          <TableHead>Route</TableHead>
          <TableHead>Status</TableHead>
          <TableHead className="text-right">Actions</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {loading ? (
          <TableRow>
            <TableCell colSpan={7} className="h-24 text-center text-zinc-500">
              Loading buses…
            </TableCell>
          </TableRow>
        ) : buses.length === 0 ? (
          <TableRow>
            <TableCell colSpan={7} className="h-24 text-center text-zinc-500">
              No buses found in MongoDB.
            </TableCell>
          </TableRow>
        ) : (
          buses.map((bus) => (
            <TableRow key={bus.id} className="hover:bg-zinc-50 dark:hover:bg-zinc-800/50">
              <TableCell className="font-mono font-semibold">{bus.registrationNumber}</TableCell>
              <TableCell>
                <Badge
                  variant="outline"
                  className={
                    bus.type === "Electric"
                      ? "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 border-none"
                      : bus.type === "AC"
                      ? "bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400 border-none"
                      : "bg-zinc-500/10 text-zinc-600 dark:bg-zinc-500/20 dark:text-zinc-300 border-none"
                  }
                >
                  {bus.type}
                </Badge>
              </TableCell>
              <TableCell>{bus.capacity}</TableCell>
              <TableCell>{bus.depot}</TableCell>
              <TableCell className="font-mono text-xs">{bus.assignedRouteCode || "—"}</TableCell>
              <TableCell>
                <Badge
                  variant="outline"
                  className={
                    bus.status === "Active"
                      ? "border-green-500/40 bg-green-500/10 text-green-600 dark:text-green-400"
                      : bus.status === "Maintenance"
                      ? "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400"
                      : "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400"
                  }
                >
                  {bus.status}
                </Badge>
              </TableCell>
              <TableCell className="text-right">
                <div className="inline-flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onEdit(bus)}
                    aria-label={`Edit bus ${bus.registrationNumber}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => onDelete(bus)}
                    className="text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
                    aria-label={`Delete bus ${bus.registrationNumber}`}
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
  );
}
