"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Bell, Menu, Moon, Sun, LogOut, Ticket } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/components/auth/auth-context";
import { PassItem, passesApi } from "@/lib/api";

export function Header({ onOpenMobileMenu }: { onOpenMobileMenu?: () => void }) {
  const { setTheme, resolvedTheme } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, isAuthenticated } = useAuth();
  const [pendingPasses, setPendingPasses] = React.useState<PassItem[]>([]);

  React.useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    passesApi
      .getPending()
      .then((list) => {
        if (!cancelled) setPendingPasses(list);
      })
      .catch(() => {
        // ignore transient polling failure
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, pathname]);

  const currentSection =
    pathname === "/"
      ? "Dashboard"
      : pathname
          .replace("/", "")
          .split("-")
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(" ");

  const initials = (user?.name || "A")
    .split(" ")
    .filter(Boolean)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const handleLogout = async () => {
    await logout();
    router.replace("/login");
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-white/80 dark:bg-zinc-950/80 px-4 backdrop-blur-xl md:px-6">
      <div className="flex items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="md:hidden"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-2 text-sm text-zinc-500 dark:text-zinc-400">
          <span className="hidden sm:inline">AMTS Admin</span>
          <span className="hidden sm:inline">/</span>
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
            {currentSection}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="relative" aria-label="Pending pass notifications">
              <Bell className="h-5 w-5" />
              {pendingPasses.length > 0 && (
                <Badge className="absolute -right-1 -top-1 h-5 min-w-5 flex items-center justify-center rounded-full px-1 bg-red-500 text-white border-white dark:border-zinc-950 border-2 text-[10px]">
                  {pendingPasses.length}
                </Badge>
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <DropdownMenuLabel>
              Pending Pass Approvals ({pendingPasses.length})
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            {pendingPasses.length === 0 ? (
              <div className="p-4 text-center text-xs text-zinc-500">
                No pending pass requests right now.
              </div>
            ) : (
              <div className="flex flex-col gap-1 p-1 max-h-60 overflow-y-auto">
                {pendingPasses.slice(0, 5).map((p) => (
                  <Link
                    key={p.id}
                    href="/passes"
                    className="flex flex-col gap-0.5 p-2 hover:bg-zinc-100 dark:hover:bg-zinc-800 rounded-md transition-colors"
                  >
                    <span className="text-sm font-medium">{p.name}</span>
                    <span className="text-xs text-zinc-500">
                      {p.id} · {p.type}
                    </span>
                  </Link>
                ))}
              </div>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/passes")} className="justify-center text-blue-600 cursor-pointer">
              <Ticket className="mr-2 h-4 w-4" />
              Manage Pass Approvals
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <Button
          variant="ghost"
          size="icon"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          aria-label="Toggle color theme"
        >
          <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
          <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
        </Button>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="relative h-8 w-8 rounded-full" aria-label="Account menu">
              <Avatar className="h-8 w-8">
                <AvatarFallback className="bg-blue-600 text-white font-medium text-xs">
                  {initials}
                </AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent className="w-56" align="end">
            <DropdownMenuLabel className="font-normal">
              <div className="flex flex-col space-y-1">
                <p className="text-sm font-medium leading-none">{user?.name || "Administrator"}</p>
                <p className="text-xs leading-none text-zinc-500 truncate">{user?.email}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push("/routes")} className="cursor-pointer">
              Routes
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push("/passes")} className="cursor-pointer">
              Passes
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleLogout}
              className="text-red-600 focus:text-red-600 cursor-pointer"
            >
              <LogOut className="mr-2 h-4 w-4" />
              Log out
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
