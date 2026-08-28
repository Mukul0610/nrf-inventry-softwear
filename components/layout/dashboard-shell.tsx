"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { Toaster } from "@/components/ui/sonner";

interface DashboardShellProps {
  children: React.ReactNode;
  businessName: string;
}

export function DashboardShell({ children, businessName }: DashboardShellProps) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Desktop Sidebar */}
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed(!collapsed)}
        businessName={businessName}
      />

      {/* Mobile Navigation */}
      <MobileNav businessName={businessName} />

      {/* Main Content */}
      <main
        className={cn(
          "transition-all duration-300",
          "pt-14 pb-20 lg:pt-0 lg:pb-0", // Mobile: top+bottom nav padding
          collapsed ? "lg:ml-[68px]" : "lg:ml-[240px]"
        )}
      >
        <div className="p-4 lg:p-6 max-w-[1400px]">
          {children}
        </div>
      </main>

      <Toaster position="top-right" richColors />
    </div>
  );
}
