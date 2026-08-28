"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard, Receipt, ShoppingCart, Box, Users,
  Menu, X, Package, Warehouse, Truck, IndianRupee,
  BarChart3, Settings, LogOut, ShoppingBag,
} from "lucide-react";
import { Button } from "@/components/ui/button"
import { LinkButton } from "@/components/ui/link-button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useState } from "react";
import { logoutAction } from "@/server/actions/auth";

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "New Sale", href: "/sales/new", icon: Receipt },
  { label: "Sales", href: "/sales", icon: ShoppingCart },
  { label: "Purchases", href: "/purchases", icon: Package },
  { label: "Products", href: "/products", icon: Box },
  { label: "Inventory", href: "/inventory", icon: Warehouse },
  { label: "Customers", href: "/customers", icon: Users },
  { label: "Suppliers", href: "/suppliers", icon: Truck },
  { label: "Payments", href: "/payments", icon: IndianRupee },
  { label: "Reports", href: "/reports", icon: BarChart3 },
  { label: "Settings", href: "/settings", icon: Settings },
];

// Bottom nav shows 5 most important items on mobile
const BOTTOM_NAV = [
  { label: "Home", href: "/dashboard", icon: LayoutDashboard },
  { label: "Sale", href: "/sales/new", icon: Receipt },
  { label: "Products", href: "/products", icon: Box },
  { label: "Customers", href: "/customers", icon: Users },
  { label: "More", href: "#menu", icon: Menu },
];

interface MobileNavProps {
  businessName: string;
}

export function MobileNav({ businessName }: MobileNavProps) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <>
      {/* Top Bar */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 h-14 bg-white border-b flex items-center px-4 gap-3">
        <div className="flex items-center justify-center w-8 h-8 bg-primary rounded-lg">
          <ShoppingBag className="w-4 h-4 text-primary-foreground" />
        </div>
        <span className="font-semibold text-sm truncate flex-1">{businessName}</span>
      </div>

      {/* Bottom Navigation */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white border-t">
        <nav className="flex items-center justify-around h-16 px-1">
          {BOTTOM_NAV.map((item) => {
            const Icon = item.icon;
            
            if (item.href === "#menu") {
              return (
                <Sheet key="menu" open={open} onOpenChange={setOpen}>
                  <SheetTrigger className="flex flex-col items-center gap-1 px-2 py-1 text-muted-foreground">
                    <Icon className="h-5 w-5" />
                    <span className="text-[10px]">{item.label}</span>
                  </SheetTrigger>
                  <SheetContent side="left" className="w-[280px] p-0">
                    <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
                    <div className="flex h-14 items-center border-b px-4 gap-2">
                      <div className="flex items-center justify-center w-8 h-8 bg-primary rounded-lg">
                        <ShoppingBag className="w-4 h-4 text-primary-foreground" />
                      </div>
                      <span className="font-semibold text-sm">{businessName}</span>
                    </div>
                    <ScrollArea className="h-[calc(100vh-7rem)]">
                      <nav className="space-y-1 p-3">
                        {NAV_ITEMS.map((navItem) => {
                          const NavIcon = navItem.icon;
                          const isActive = pathname === navItem.href ||
                            (navItem.href !== "/dashboard" && pathname.startsWith(navItem.href));
                          
                          return (
                            <Link
                              key={navItem.href}
                              href={navItem.href}
                              onClick={() => setOpen(false)}
                              className={cn(
                                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                                isActive
                                  ? "bg-primary text-primary-foreground"
                                  : "text-muted-foreground hover:bg-accent"
                              )}
                            >
                              <NavIcon className="h-5 w-5" />
                              <span>{navItem.label}</span>
                            </Link>
                          );
                        })}
                      </nav>
                    </ScrollArea>
                    <div className="border-t p-3">
                      <form action={logoutAction}>
                        <Button variant="ghost" type="submit" className="w-full justify-start gap-3">
                          <LogOut className="h-5 w-5" />
                          <span>Logout</span>
                        </Button>
                      </form>
                    </div>
                  </SheetContent>
                </Sheet>
              );
            }

            const isActive = pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center gap-1 px-2 py-1 transition-colors",
                  isActive ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className="h-5 w-5" />
                <span className="text-[10px] font-medium">{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
