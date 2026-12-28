"use client";

import * as React from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/components/auth/auth-context";
import { DashboardLayout } from "@/components/layout/dashboard-layout";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, isChecking } = useAuth();
  const isLoginRoute = pathname === "/login";

  React.useEffect(() => {
    if (isChecking) return;
    if (!isAuthenticated && !isLoginRoute) {
      router.replace("/login");
    } else if (isAuthenticated && isLoginRoute) {
      router.replace("/");
    }
  }, [isAuthenticated, isChecking, isLoginRoute, router]);

  if (isLoginRoute) {
    return <>{children}</>;
  }

  if (isChecking || !isAuthenticated) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-zinc-50 dark:bg-zinc-950">
        <div className="flex flex-col items-center gap-3 text-sm text-zinc-500 dark:text-zinc-400">
          <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
          <span>Verifying admin session…</span>
        </div>
      </div>
    );
  }

  return <DashboardLayout>{children}</DashboardLayout>;
}
