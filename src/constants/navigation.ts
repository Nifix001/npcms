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
        href: "/participants",
        icon: Users,
      },
      {
        title: "Schools",
        href: "/schools",
        icon: School,
      },
      {
        title: "States & FCT",
        href: "/states",
        icon: MapPinned,
        roles: ["SUPER_ADMIN", "NATIONAL_ADMIN"],
      },
      {
        title: "Verification",
        href: "/verification",
        icon: ShieldCheck,
      },
      {
        title: "Biometrics",
        href: "/biometrics",
        icon: Fingerprint,
      },
    ],
  },
  {
    title: "Data Management",
    items: [
      {
        title: "Bulk Upload",
        href: "/bulk-upload",
        icon: FileSpreadsheet,
      },
      {
        title: "Photo Uploads",
        href: "/photo-uploads",
        icon: Images,
      },
      {
        title: "Documents",
        href: "/documents",
        icon: Files,
      },
      {
        title: "ID Cards",
        href: "/id-cards",
        icon: IdCard,
      },
      {
        title: "Exports",
        href: "/exports",
        icon: Download,
      },
    ],
  },
  {
    title: "Administration",
    items: [
      {
        title: "Administrators",
        href: "/administrators",
        icon: UserCog,
        roles: ["SUPER_ADMIN", "NATIONAL_ADMIN"],
      },
      {
        title: "Audit Logs",
        href: "/audit-logs",
        icon: History,
      },
      {
        title: "Settings",
        href: "/settings",
        icon: Settings,
      },
    ],
  },
];
