"use client";

import * as React from "react";
import * as z from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { BusItem, BusPayload } from "@/lib/api";

const busSchema = z.object({
  registrationNumber: z
    .string()
    .trim()
    .min(6, "Registration must be at least 6 characters")
    .max(20, "Registration must be 20 characters or fewer"),
  type: z.enum(["AC", "Non-AC", "Electric"]),
  capacity: z.coerce.number().int().min(10, "Capacity must be 10–120").max(120, "Capacity must be 10–120"),
  status: z.enum(["Active", "Maintenance", "Inactive"]),
  depot: z.string().trim().min(2, "Depot name is required").max(80),
  assignedRouteCode: z.string().trim().max(20).optional(),
});

export function BusForm({
  initialBus,
  onSave,
  onCancel,
}: {
  initialBus?: BusItem | null;
  onSave: (payload: BusPayload) => Promise<void>;
  onCancel: () => void;
}) {
  const [form, setForm] = React.useState({
    registrationNumber: initialBus?.registrationNumber || "",
    type: (initialBus?.type || "Non-AC") as "AC" | "Non-AC" | "Electric",
    capacity: String(initialBus?.capacity ?? 45),
    status: (initialBus?.status || "Active") as "Active" | "Maintenance" | "Inactive",
    depot: initialBus?.depot || "",
    assignedRouteCode: initialBus?.assignedRouteCode || "",
  });
  const [errors, setErrors] = React.useState<Record<string, string>>({});
  const [isSubmitting, setIsSubmitting] = React.useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrors({});

    const parsed = busSchema.safeParse(form);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      parsed.error.issues.forEach((issue) => {
        nextErrors[String(issue.path[0])] = issue.message;
      });
      setErrors(nextErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await onSave({
        ...parsed.data,
        registrationNumber: parsed.data.registrationNumber.toUpperCase(),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 pt-2">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="bus-reg">Registration Number *</Label>
          <Input
            id="bus-reg"
            value={form.registrationNumber}
            onChange={(e) => setForm((f) => ({ ...f, registrationNumber: e.target.value }))}
            placeholder="GJ-01-XX-1234"
          />
          {errors.registrationNumber && (
            <p className="text-xs text-red-500">{errors.registrationNumber}</p>
          )}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bus-capacity">Seating Capacity *</Label>
          <Input
            id="bus-capacity"
            type="number"
            min={10}
            max={120}
            value={form.capacity}
            onChange={(e) => setForm((f) => ({ ...f, capacity: e.target.value }))}
          />
          {errors.capacity && <p className="text-xs text-red-500">{errors.capacity}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="bus-type">Bus Type</Label>
          <select
            id="bus-type"
            value={form.type}
            onChange={(e) =>
              setForm((f) => ({ ...f, type: e.target.value as "AC" | "Non-AC" | "Electric" }))
            }
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none dark:bg-zinc-900"
          >
            <option value="Non-AC">Non-AC</option>
            <option value="AC">AC</option>
            <option value="Electric">Electric</option>
          </select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bus-status">Status</Label>
          <select
            id="bus-status"
            value={form.status}
            onChange={(e) =>
              setForm((f) => ({
                ...f,
                status: e.target.value as "Active" | "Maintenance" | "Inactive",
              }))
            }
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none dark:bg-zinc-900"
          >
            <option value="Active">Active</option>
            <option value="Maintenance">Maintenance</option>
            <option value="Inactive">Inactive</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor="bus-depot">Assigned Depot *</Label>
          <Input
            id="bus-depot"
            value={form.depot}
            onChange={(e) => setForm((f) => ({ ...f, depot: e.target.value }))}
            placeholder="Vasna Depot"
          />
          {errors.depot && <p className="text-xs text-red-500">{errors.depot}</p>}
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bus-route">Assigned Route Code</Label>
          <Input
            id="bus-route"
            value={form.assignedRouteCode}
            onChange={(e) => setForm((f) => ({ ...f, assignedRouteCode: e.target.value }))}
            placeholder="e.g. 101"
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-3">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting} className="bg-blue-600 hover:bg-blue-700 text-white">
          {isSubmitting ? "Saving…" : initialBus ? "Update Bus" : "Register Bus"}
        </Button>
      </div>
    </form>
  );
}
