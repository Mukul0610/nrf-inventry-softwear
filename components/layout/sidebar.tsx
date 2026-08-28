"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Receipt, ShoppingCart, Package, Box,
  Warehouse, Users, Truck, IndianRupee, BarChart3, Settings,
  ChevronLeft, LogOut, ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button"
import { LinkButton } from "@/components/ui/link-button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { logoutAction } from "@/server/actions/auth";

const iconMap = {
  LayoutDashboard, Receipt, ShoppingCart, Package, Box,
  Warehouse, Users, Truck, IndianRupee, BarChart3, Settings,
};

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: "LayoutDashboard" },
  { label: "New Sale", href: "/sales/new", icon: "Receipt" },
  { label: "Sales", href: "/sales", icon: "ShoppingCart" },
  { label: "Purchases", href: "/purchases", icon: "Package" },
  { label: "Products", href: "/products", icon: "Box" },
  { label: "Inventory", href: "/inventory", icon: "Warehouse" },
  { label: "Customers", href: "/customers", icon: "Users" },
  { label: "Suppliers", href: "/suppliers", icon: "Truck" },
  { label: "Payments", href: "/payments", icon: "IndianRupee" },
  { label: "Reports", href: "/reports", icon: "BarChart3" },
  { label: "Settings", href: "/settings", icon: "Settings" },
] as const;

interface SidebarProps {
  collapsed: boolean;
  onToggle: () => void;
  businessName: string;
}

export function Sidebar({ collapsed, onToggle, businessName }: SidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen border-r bg-white transition-all duration-300 hidden lg:flex flex-col",
        collapsed ? "w-[68px]" : "w-[240px]"
      )}
    >
      {/* Header */}
      <div className="flex h-14 items-center border-b px-3 gap-2">
        <div className="flex items-center justify-center w-9 h-9 bg-primary rounded-lg shrink-0">
          <ShoppingBag className="w-5 h-5 text-primary-foreground" />
        </div>
        {!collapsed && (
          <span className="font-semibold text-sm truncate">{businessName}</span>
        )}
        <Button
          variant="ghost"
          size="icon"
          className={cn("ml-auto h-8 w-8 shrink-0", collapsed && "ml-0")}
          onClick={onToggle}
        >
          <ChevronLeft className={cn("h-4 w-4 transition-transform", collapsed && "rotate-180")} />
        </Button>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 py-2">
        <nav className="space-y-1 px-2">
          {NAV_ITEMS.map((item) => {
            const Icon = iconMap[item.icon as keyof typeof iconMap];
            const isActive = pathname === item.href || 
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
                  collapsed && "justify-center px-2"
                )}
                title={collapsed ? item.label : undefined}
              >
                <Icon className="h-5 w-5 shrink-0" />
                {!collapsed && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>
      </ScrollArea>

      {/* Logout */}
      <div className="border-t p-2">
        <form action={logoutAction}>
          <Button
            type="submit"
            variant="ghost"
            className={cn(
              "w-full justify-start gap-3 text-muted-foreground",
              collapsed && "justify-center px-2"
            )}
          >
            <LogOut className="h-5 w-5 shrink-0" />
            {!collapsed && <span>Logout</span>}
          </Button>
        </form>
      </div>
    </aside>
  );
}
