import { requireAuth } from "@/server/actions/auth";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireAuth();

  return (
    <DashboardShell businessName={user.business.name}>
      {children}
    </DashboardShell>
  );
}
