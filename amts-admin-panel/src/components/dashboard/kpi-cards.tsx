"use client";

import * as React from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { IndianRupee, Map, Ticket, ReceiptText, Mail, Clock, BusFront, Users } from "lucide-react";
import { cn } from "@/lib/utils";

export interface DashboardStats {
  totalRevenue: number;
  routesCount: number;
  totalSeats: number;
  activeBuses: number;
  busesCount: number;
  usersCount: number;
  activePasses: number;
  pendingPasses: number;
  ticketsCount: number;
  subscribersCount: number;
}

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.06 },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3 } },
};

export function KpiCards({ stats, loading }: { stats: DashboardStats; loading: boolean }) {
  const cards = [
    {
      title: "Ticket Revenue",
      value: `₹${stats.totalRevenue.toLocaleString("en-IN")}`,
      sub: `${stats.ticketsCount} booking${stats.ticketsCount === 1 ? "" : "s"}`,
      icon: IndianRupee,
      color: "text-green-600 dark:text-green-400",
      bgColor: "bg-green-100 dark:bg-green-900/25",
    },
    {
      title: "Pending Approvals",
      value: String(stats.pendingPasses),
      sub: "Awaiting document review",
      icon: Clock,
      color: "text-amber-600 dark:text-amber-400",
      bgColor: "bg-amber-100 dark:bg-amber-900/25",
    },
    {
      title: "Active Passes",
      value: String(stats.activePasses),
      sub: "Approved digital passes",
      icon: Ticket,
      color: "text-blue-600 dark:text-blue-400",
      bgColor: "bg-blue-100 dark:bg-blue-900/25",
    },
    {
      title: "Configured Routes",
      value: String(stats.routesCount),
      sub: `${stats.totalSeats} total seats available`,
      icon: Map,
      color: "text-indigo-600 dark:text-indigo-400",
      bgColor: "bg-indigo-100 dark:bg-indigo-900/25",
    },
    {
      title: "Active Buses",
      value: `${stats.activeBuses}/${stats.busesCount}`,
      sub: "In-service fleet vehicles",
      icon: BusFront,
      color: "text-emerald-600 dark:text-emerald-400",
      bgColor: "bg-emerald-100 dark:bg-emerald-900/25",
    },
    {
      title: "Registered Users",
      value: String(stats.usersCount),
      sub: "Citizen & admin accounts",
      icon: Users,
      color: "text-violet-600 dark:text-violet-400",
      bgColor: "bg-violet-100 dark:bg-violet-900/25",
    },
    {
      title: "Tickets Sold",
      value: String(stats.ticketsCount),
      sub: "Confirmed bookings",
      icon: ReceiptText,
      color: "text-rose-600 dark:text-rose-400",
      bgColor: "bg-rose-100 dark:bg-rose-900/25",
    },
    {
      title: "Newsletter Subscribers",
      value: String(stats.subscribersCount),
      sub: "Active email updates",
      icon: Mail,
      color: "text-cyan-600 dark:text-cyan-400",
      bgColor: "bg-cyan-100 dark:bg-cyan-900/25",
    },
  ];

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
    >
      {cards.map((kpi) => (
        <motion.div key={kpi.title} variants={itemVariants}>
          <Card className="border border-zinc-200/70 dark:border-zinc-800 shadow-sm bg-white/80 dark:bg-zinc-900/60 backdrop-blur-xl">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                {kpi.title}
              </CardTitle>
              <div className={cn("p-2 rounded-full", kpi.bgColor)}>
                <kpi.icon className={cn("h-4 w-4", kpi.color)} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
                {loading ? "…" : kpi.value}
              </div>
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{kpi.sub}</p>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </motion.div>
  );
}
