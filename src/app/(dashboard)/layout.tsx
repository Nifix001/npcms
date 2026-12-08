import { DashboardShell } from "@/components/layout/dashboard-shell";
import { AdminProvider } from "@/providers/admin-provider";
import { QueryProvider } from "@/providers/query-provider";

// import type { AdminProfile } from "@/types/auth.types";

// const mockAdmin: AdminProfile = {
//   id: "demo-admin-002",
//   fullName: "Ondo State Admin",
//   email: "ondo@example.com",
//   role: "STATE_ADMIN",
//   stateId: "ON",
//   stateName: "Ondo State",
// };

// const mockAdmin: AdminProfile = {
//   id: "demo-admin-001",
//   fullName: "National Admin",
//   email: "admin@example.com",
//   role: "NATIONAL_ADMIN",
//   stateId: null,
//   stateName: null,
// };


import type {
  ReactNode,
} from "react";

import {
  requireAdmin,
} from "@/features/auth/services/auth.service";

// export const dynamic = "force-dynamic";

interface DashboardLayoutProps {
  children: ReactNode;
}

export default async function DashboardLayout({
  children,
}: DashboardLayoutProps) {
  const admin = await requireAdmin();

  // const demoEnabled = process.env.NODE_ENV === "development" && process.env.NPCMS_ENABLE_DEMO_DATA === "true";

  return (
    <AdminProvider admin={admin}>
      <QueryProvider key={admin.id}>
        <DashboardShell admin={admin}>
          {/* {demoEnabled ? (
            <>
              <div className="mb-5 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-sm">
                Development mode: authentication
                is connected to Supabase, but
                operational records are still
                demonstration data.
              </div>
              {children}
              
              </>
              ) : ( */}
          <>
            <div className="space-y-3 rounded-xl border p-6">
              <h1 className="text-xl font-semibold">
                Welcome, {admin.fullName}
              </h1>

              <p className="text-sm text-muted-foreground">
                Your administrator account is
                authenticated successfully.
                Operational modules will become
                available after database integration.
              </p>
            </div>
              {children}
          </>
          {/* )} */}
        </DashboardShell>
      </QueryProvider>
    </AdminProvider>
  );
}


// export default function DashboardLayout({
//   children,
// }: {
//   children: React.ReactNode;
// }) {
//   // Prevent the unauthenticated mock dashboard
//   // from being exposed in production.
//   if (process.env.NODE_ENV === "production") {
//     notFound();
//   }

//   return (
//     <AdminProvider admin={mockAdmin}>
//       <DashboardShell admin={mockAdmin}>
//         {children}
//       </DashboardShell>
//     </AdminProvider>
//   );
// }
