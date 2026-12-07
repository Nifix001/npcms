import { notFound } from "next/navigation";

import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminProvider } from "@/providers/admin-provider";

import type { AdminProfile } from "@/types/auth.types";

// const mockAdmin: AdminProfile = {
//   id: "demo-admin-002",
//   fullName: "Ondo State Admin",
//   email: "ondo@example.com",
//   role: "STATE_ADMIN",
//   stateId: "ON",
//   stateName: "Ondo State",
// };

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
  // Prevent the unauthenticated mock dashboard
  // from being exposed in production.
  if (process.env.NODE_ENV === "production") {
    notFound();
  }

  return (
    <AdminProvider admin={mockAdmin}>
      <DashboardShell admin={mockAdmin}>
        {children}
      </DashboardShell>
    </AdminProvider>
  );
}
