
import { DashboardShell } from "@/components/layout/dashboard-shell";
import type { AdminProfile } from "@/types/auth.types";

const mockAdmin: AdminProfile = {
  id: "demo-admin-001",
  fullName: "National Admin",
  email: "admin@example.com",
  role: "NATIONAL_ADMIN",
  stateId: null,
  stateName: null,
};

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Temporary development layout.
  // Replace with server-side authentication and authorization
  // before deploying or connecting real participant data.

  return (
    <DashboardShell admin={mockAdmin}>
      {children}
    </DashboardShell>
  );
}
