// import {
//   LayoutDashboard,
//   Users,
//   School,
//   MapPinned,
//   ShieldCheck,
//   Fingerprint,
//   FileSpreadsheet,
//   Images,
//   Files,
//   IdCard,
//   Download,
//   UserCog,
//   History,
//   Settings,
//   type LucideIcon,
// } from "lucide-react";

// import type { AdminRole } from "@/types/auth.types";

// export interface NavigationItem {
//   title: string;
//   href: string;
//   icon: LucideIcon;
//   roles?: AdminRole[];
// }

// export interface NavigationGroup {
//   title: string;
//   items: NavigationItem[];
// }

// export const navigation: NavigationGroup[] = [
//   {
//     title: "Workspace",
//     items: [
//       {
//         title: "Overview",
//         href: "/dashboard",
//         icon: LayoutDashboard,
//       },
//       {
//         title: "Participants",
//         href: "/participants",
//         icon: Users,
//       },
//       {
//         title: "Schools",
//         href: "/schools",
//         icon: School,
//       },
//       {
//         title: "States & FCT",
//         href: "/states",
//         icon: MapPinned,
//         roles: ["SUPER_ADMIN", "NATIONAL_ADMIN"],
//       },
//       {
//         title: "Verification",
//         href: "/verification",
//         icon: ShieldCheck,
//       },
//       {
//         title: "Biometrics",
//         href: "/biometrics",
//         icon: Fingerprint,
//       },
//     ],
//   },
//   {
//     title: "Data Management",
//     items: [
//       {
//         title: "Bulk Upload",
//         href: "/bulk-upload",
//         icon: FileSpreadsheet,
//       },
//       {
//         title: "Photo Uploads",
//         href: "/photo-uploads",
//         icon: Images,
//       },
//       {
//         title: "Documents",
//         href: "/documents",
//         icon: Files,
//       },
//       {
//         title: "ID Cards",
//         href: "/id-cards",
//         icon: IdCard,
//       },
//       {
//         title: "Exports",
//         href: "/exports",
//         icon: Download,
//       },
//     ],
//   },
//   {
//     title: "Administration",
//     items: [
//       {
//         title: "Administrators",
//         href: "/administrators",
//         icon: UserCog,
//         roles: ["SUPER_ADMIN", "NATIONAL_ADMIN"],
//       },
//       {
//         title: "Audit Logs",
//         href: "/audit-logs",
//         icon: History,
//       },
//       {
//         title: "Settings",
//         href: "/settings",
//         icon: Settings,
//       },
//     ],
//   },
// ];

import {
  LayoutDashboard,
  Users,
  School,
  MapPinned,
  ShieldCheck,
  Fingerprint,
  FileSpreadsheet,
  Images,
  FileText,
  IdCard,
  Download,
  Trophy,
  UserCog,
  History,
  Settings,
  type LucideIcon,
} from "lucide-react";

import {
  PERMISSIONS,
  type Permission,
} from "@/features/authorization/constants/permissions";

export interface NavigationItem {
  title: string;
  href: string;
  icon: LucideIcon;
  permission: Permission;
}

export interface NavigationGroup {
  title: string;
  items: NavigationItem[];
}

export const navigationGroups: NavigationGroup[] = [
  {
    title: "Workspace",

    items: [
      {
        title: "Overview",
        href: "/dashboard",
        icon: LayoutDashboard,
        permission: PERMISSIONS.DASHBOARD_VIEW,
      },
      {
        title: "Participants",
        href: "/participants",
        icon: Users,
        permission: PERMISSIONS.PARTICIPANTS_VIEW,
      },
      {
        title: "Schools",
        href: "/schools",
        icon: School,
        permission: PERMISSIONS.SCHOOLS_VIEW,
      },
      {
        title: "States & FCT",
        href: "/states",
        icon: MapPinned,
        permission: PERMISSIONS.STATES_VIEW,
      },
      {
        title: "Verification",
        href: "/verification",
        icon: ShieldCheck,
        permission: PERMISSIONS.VERIFICATION_VIEW,
      },
      {
        title: "Biometrics",
        href: "/biometrics",
        icon: Fingerprint,
        permission: PERMISSIONS.BIOMETRICS_VIEW,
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
        permission: PERMISSIONS.IMPORTS_VIEW,
      },
      {
        title: "Photo Uploads",
        href: "/photo-uploads",
        icon: Images,
        permission: PERMISSIONS.PHOTOS_VIEW,
      },
      {
        title: "Documents",
        href: "/documents",
        icon: FileText,
        permission: PERMISSIONS.DOCUMENTS_VIEW,
      },
      {
        title: "ID Cards",
        href: "/id-cards",
        icon: IdCard,
        permission: PERMISSIONS.ID_CARDS_VIEW,
      },
      {
        title: "Exports",
        href: "/exports",
        icon: Download,
        permission: PERMISSIONS.EXPORTS_VIEW,
      },
    ],
  },

  {
    title: "Competition Setup",
    items: [
      {
        title: "Sports & Events",
        href: "/sports-events",
        icon: Trophy,
        permission: PERMISSIONS.SPORTS_VIEW,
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
        permission: PERMISSIONS.ADMINISTRATORS_VIEW,
      },
      {
        title: "Audit Logs",
        href: "/audit-logs",
        icon: History,
        permission: PERMISSIONS.AUDIT_LOGS_VIEW,
      },
      {
        title: "Settings",
        href: "/settings",
        icon: Settings,
        permission: PERMISSIONS.SETTINGS_VIEW,
      },
    ],
  },
];
