import Link from "next/link";

import {
  ArrowUpRight,
  Building2,
  CreditCard,
  Download,
  FileText,
  Fingerprint,
  ShieldCheck,
  Upload,
  Users,
} from "lucide-react";

import type { LucideIcon } from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

import {
  PERMISSIONS,
} from "@/features/authorization/constants/permissions";

import {
  hasPermission,
} from "@/features/authorization/utils/permissions";

import type {
  DashboardAdministratorRole,
} from "../types/dashboard-filter-options.types";

type DashboardPermission =
  (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

interface QuickAction {
  id: string;
  title: string;
  description: string;
  href: string;
  permission: DashboardPermission;
  icon: LucideIcon;
}

const QUICK_ACTIONS: QuickAction[] = [
  {
    id: "participants",
    title: "Manage participants",
    description: "Register and manage participant records.",
    href: "/participants",
    permission: PERMISSIONS.PARTICIPANTS_VIEW,
    icon: Users,
  },
  {
    id: "schools",
    title: "Manage schools",
    description: "View and manage registered schools.",
    href: "/schools",
    permission: PERMISSIONS.SCHOOLS_VIEW,
    icon: Building2,
  },
  {
    id: "verification",
    title: "Verification",
    description: "Access participant verification records.",
    href: "/verification",
    permission: PERMISSIONS.VERIFICATION_VIEW,
    icon: ShieldCheck,
  },
  {
    id: "biometrics",
    title: "Biometrics",
    description: "Manage biometric compliance requirements.",
    href: "/biometrics",
    permission: PERMISSIONS.BIOMETRICS_VIEW,
    icon: Fingerprint,
  },
  {
    id: "documents",
    title: "Documents",
    description: "Manage participant registration documents.",
    href: "/documents",
    permission: PERMISSIONS.DOCUMENTS_VIEW,
    icon: FileText,
  },
  {
    id: "id-cards",
    title: "ID cards",
    description: "Access participant identification cards.",
    href: "/id-cards",
    permission: PERMISSIONS.ID_CARDS_VIEW,
    icon: CreditCard,
  },
  {
    id: "imports",
    title: "Data imports",
    description: "Access bulk registration and import tools.",
    href: "/imports",
    permission: PERMISSIONS.IMPORTS_VIEW,
    icon: Upload,
  },
  {
    id: "exports",
    title: "Data exports",
    description: "Access reports and data export tools.",
    href: "/exports",
    permission: PERMISSIONS.EXPORTS_VIEW,
    icon: Download,
  },
];

interface DashboardQuickActionsProps {
  administratorRole: DashboardAdministratorRole;
}

export function DashboardQuickActions({
  administratorRole,
}: DashboardQuickActionsProps) {
  const availableActions = QUICK_ACTIONS.filter(
    (action) =>
      hasPermission(
        administratorRole,
        action.permission
      )
  );

  if (availableActions.length === 0) {
    return null;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick actions</CardTitle>

        <CardDescription>
          Shortcuts to authorized management modules.
          Each module uses its own filters.
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {availableActions.map((action) => {
            const Icon = action.icon;

            return (
              <Link
                key={action.id}
                href={action.href}
                className="group flex flex-col gap-3 rounded-lg border p-4 transition-colors hover:border-primary/40 hover:bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-center justify-between">
                  <div className="rounded-lg bg-muted p-2.5">
                    <Icon
                      className="size-5 text-primary"
                      aria-hidden="true"
                    />
                  </div>

                  <ArrowUpRight
                    className="size-4 text-muted-foreground transition-colors group-hover:text-primary"
                    aria-hidden="true"
                  />
                </div>

                <div className="space-y-1">
                  <p className="text-sm font-medium">
                    {action.title}
                  </p>

                  <p className="text-xs leading-relaxed text-muted-foreground">
                    {action.description}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}