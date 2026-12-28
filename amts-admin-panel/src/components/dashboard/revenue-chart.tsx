"use client";

import * as React from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useTheme } from "next-themes";
import { TicketItem } from "@/lib/api";

export function RevenueChart({
  tickets,
  loading,
}: {
  tickets: TicketItem[];
  loading: boolean;
}) {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === "dark";

  const chartData = React.useMemo(() => {
    const byDate = new Map<string, { date: string; revenue: number; tickets: number }>();
    tickets.forEach((t) => {
      const key = (t.createdAt ? t.createdAt.slice(0, 10) : t.travelDate) || "Unknown";
      const existing = byDate.get(key) || { date: key, revenue: 0, tickets: 0 };
      existing.revenue += Number(t.totalFare) || 0;
      existing.tickets += 1;
      byDate.set(key, existing);
    });
    return Array.from(byDate.values()).sort((a, b) => a.date.localeCompare(b.date));
  }, [tickets]);

  return (
    <Card className="border border-zinc-200/70 dark:border-zinc-800 shadow-sm bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl h-full flex flex-col">
      <CardHeader>
        <CardTitle className="text-lg text-zinc-900 dark:text-zinc-50">Revenue Analytics</CardTitle>
        <CardDescription>Daily confirmed ticket revenue from MongoDB.</CardDescription>
      </CardHeader>
      <CardContent className="flex-1 min-h-[300px] flex items-center justify-center">
        {loading ? (
          <p className="text-sm text-zinc-500">Loading revenue data…</p>
        ) : chartData.length === 0 ? (
          <div className="text-center space-y-1 text-sm text-zinc-500 dark:text-zinc-400">
            <p className="font-medium">No ticket revenue recorded yet</p>
            <p className="text-xs">Bookings created in the passenger app will appear here automatically.</p>
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={chartData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
              <defs>
                <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#2563eb" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#2563eb" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke={isDark ? "#3f3f46" : "#e4e4e7"}
              />
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={{ fill: isDark ? "#a1a1aa" : "#71717a", fontSize: 12 }}
                dy={8}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: isDark ? "#a1a1aa" : "#71717a", fontSize: 12 }}
                tickFormatter={(value) => `₹${value}`}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: isDark ? "#18181b" : "#ffffff",
                  borderColor: isDark ? "#27272a" : "#e4e4e7",
                  borderRadius: "8px",
                  color: isDark ? "#f4f4f5" : "#18181b",
                }}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                name="Revenue (₹)"
                stroke="#2563eb"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorRevenue)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </CardContent>
    </Card>
  );
}
