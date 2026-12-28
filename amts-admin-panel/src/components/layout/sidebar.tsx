"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  Map,
  Ticket,
  ReceiptText,
  Mail,
  Bus,
  Users,
  LogOut,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { motion } from "framer-motion";
import { useAuth } from "@/components/auth/auth-context";

const sidebarNavItems = [
  { title: "Dashboard", href: "/", icon: LayoutDashboard },
  { title: "Bus Management", href: "/buses", icon: Bus },
  { title: "Route Management", href: "/routes", icon: Map },
  { title: "Pass Management", href: "/passes", icon: Ticket },
  { title: "Tickets", href: "/tickets", icon: ReceiptText },
  { title: "User Management", href: "/users", icon: Users },
  { title: "Newsletter", href: "/newsletter", icon: Mail },
];

function NavLinks({
  collapsed,
  pathname,
  onNavigate,
}: {
  collapsed: boolean;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <nav className="flex flex-col gap-1 px-2" aria-label="Admin navigation">
      {sidebarNavItems.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link key={item.href} href={item.href} onClick={onNavigate}>
            <span
              className={cn(
                "group flex items-center rounded-md px-3 py-2.5 text-sm font-medium hover:bg-zinc-100 hover:text-zinc-900 dark:hover:bg-zinc-800 dark:hover:text-zinc-50 transition-all",
                isActive
                  ? "bg-blue-50 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400"
                  : "text-zinc-600 dark:text-zinc-400",
                collapsed ? "justify-center" : "justify-start"
              )}
            >
              <item.icon
                className={cn(
                  "h-5 w-5 shrink-0",
                  collapsed ? "mr-0" : "mr-3",
                  isActive ? "text-blue-600 dark:text-blue-500" : ""
                )}
              />
              {!collapsed && <span className="truncate">{item.title}</span>}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  const [collapsed, setCollapsed] = React.useState(false);

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <motion.aside
      initial={false}
      animate={{ width: collapsed ? 80 : 256 }}
      transition={{ duration: 0.25, ease: "easeInOut" }}
      className="relative hidden md:flex flex-col h-screen sticky top-0 border-r border-zinc-200 dark:border-zinc-800 bg-white/70 dark:bg-zinc-950/70 backdrop-blur-xl shrink-0"
    >
      <div className="flex h-16 items-center justify-between px-4 border-b border-zinc-200 dark:border-zinc-800">
        {!collapsed ? (
          <Link
            href="/"
            className="flex items-center gap-2 font-bold text-lg text-blue-600 dark:text-blue-500"
          >
            <Bus className="h-6 w-6" />
            <span>AMTS Admin</span>
          </Link>
        ) : (
          <Link
            href="/"
            className="flex w-full justify-center text-blue-600 dark:text-blue-500"
            aria-label="AMTS Admin Home"
          >
            <Bus className="h-6 w-6" />
          </Link>
        )}
        <Button
          variant="ghost"
          size="icon"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="absolute -right-4 top-20 h-7 w-7 rounded-full border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 shadow-md hidden md:flex z-10"
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </Button>
      </div>

      <ScrollArea className="flex-1 py-4">
        <NavLinks collapsed={collapsed} pathname={pathname} />
      </ScrollArea>

      <div className="p-3 border-t border-zinc-200 dark:border-zinc-800">
        <Button
          variant="ghost"
          onClick={handleLogout}
          className={cn(
            "w-full text-zinc-600 dark:text-zinc-400 hover:text-red-600 dark:hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30",
            collapsed ? "justify-center px-0" : "justify-start"
          )}
        >
          <LogOut className={cn("h-5 w-5", collapsed ? "mr-0" : "mr-3")} />
          {!collapsed && <span>Logout</span>}
        </Button>
      </div>
    </motion.aside>
  );
}

export function MobileSidebarDrawer({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();

  if (!open) return null;

  const handleLogout = async () => {
    onClose();
    await logout();
    router.replace("/login");
  };

  return (
    <div className="fixed inset-0 z-50 md:hidden">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="fixed inset-y-0 left-0 w-72 max-w-[85vw] bg-white dark:bg-zinc-950 border-r border-zinc-200 dark:border-zinc-800 flex flex-col shadow-2xl">
        <div className="flex h-16 items-center justify-between px-4 border-b border-zinc-200 dark:border-zinc-800">
          <Link
            href="/"
            onClick={onClose}
            className="flex items-center gap-2 font-bold text-lg text-blue-600 dark:text-blue-500"
          >
            <Bus className="h-6 w-6" />
            <span>AMTS Admin</span>
          </Link>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close navigation menu">
            <X className="h-5 w-5" />
          </Button>
        </div>
        <ScrollArea className="flex-1 py-4">
          <NavLinks collapsed={false} pathname={pathname} onNavigate={onClose} />
        </ScrollArea>
        <div className="p-3 border-t border-zinc-200 dark:border-zinc-800">
          <Button
            variant="ghost"
            onClick={handleLogout}
            className="w-full justify-start text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30"
          >
            <LogOut className="h-5 w-5 mr-3" />
            Logout
          </Button>
        </div>
      </aside>
    </div>
  );
}
