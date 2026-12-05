import {
  LayoutDashboard,
  Users,
  School,
  MapPinned,
  ShieldCheck,
  Fingerprint,
  FileSpreadsheet,
  Images,
  Files,
  IdCard,
  Download,
  UserCog,
  History,
  Settings,
  type LucideIcon,
} from "lucide-react";

import type { AdminRole } from "@/types/auth.types";

export interface NavigationItem {
  title: string;
  href: string;
  icon: LucideIcon;
  roles?: AdminRole[];
}

export interface NavigationGroup {
  title: string;
  items: NavigationItem[];
}

export const navigation: NavigationGroup[] = [
  {
    title: "Workspace",
    items: [
      {
        title: "Overview",
        href: "/dashboard",
        icon: LayoutDashboard,
      },
      {
        title: "Participants",
        href: "/dashboard/participants",
        icon: Users,
      },
      {
        title: "Schools",
        href: "/dashboard/schools",
        icon: School,
      },
      {
        title: "States & FCT",
        href: "/dashboard/states",
        icon: MapPinned,
        roles: ["SUPER_ADMIN", "NATIONAL_ADMIN"],
      },
      {
        title: "Verification",
        href: "/dashboard/verification",
        icon: ShieldCheck,
      },
      {
        title: "Biometrics",
        href: "/dashboard/biometrics",
        icon: Fingerprint,
      },
    ],
  },
  {
    title: "Data Management",
    items: [
      {
        title: "Bulk Upload",
        href: "/dashboard/imports",
        icon: FileSpreadsheet,
      },
      {
        title: "Photo Uploads",
        href: "/dashboard/photo-uploads",
        icon: Images,
      },
      {
        title: "Documents",
        href: "/dashboard/documents",
        icon: Files,
      },
      {
        title: "ID Cards",
        href: "/dashboard/id-cards",
        icon: IdCard,
      },
      {
        title: "Exports",
        href: "/dashboard/exports",
        icon: Download,
      },
    ],
  },
  {
    title: "Administration",
    items: [
      {
        title: "Administrators",
        href: "/dashboard/administrators",
        icon: UserCog,
        roles: ["SUPER_ADMIN", "NATIONAL_ADMIN"],
      },
      {
        title: "Audit Logs",
        href: "/dashboard/audit-logs",
        icon: History,
      },
      {
        title: "Settings",
        href: "/dashboard/settings",
        icon: Settings,
      },
    ],
  },
];
