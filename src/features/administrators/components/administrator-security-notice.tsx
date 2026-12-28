import {
  ShieldCheck,
  ShieldAlert,
  LockKeyhole,
} from "lucide-react";

import type {
  AdminRole,
} from "@/types/auth.types";

interface AdministratorSecurityNoticeProps {
  role: AdminRole;
  stateName?: string | null;
}

export function AdministratorSecurityNotice({
  role,
  stateName,
}: AdministratorSecurityNoticeProps) {

  const configuration = {

    SUPER_ADMIN: {
      title: "Super administrator access",

      description:
        "You can manage national and state administrators. Super administrator accounts and your own role assignment are protected.",

      icon: ShieldCheck,
    },

    NATIONAL_ADMIN: {
      title: "National administrator access",

      description:
        "You can manage state administrators nationwide. National and super administrator accounts cannot be modified.",

      icon: ShieldAlert,
    },

    STATE_ADMIN: {
      title: "State administrator access",

      description:
        `You have read-only administrator directory access within ${
          stateName || "your assigned state"
        }. You can manage your own profile and password.`,

      icon: LockKeyhole,
    },

  }[role];

  const Icon = configuration.icon;

  return (

    <div
      role="note"
      className="flex items-start gap-3 rounded-lg border bg-muted/30 p-4"
    >

      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">

        <Icon className="size-5 text-primary" />

      </div>

      <div className="space-y-1">

        <p className="text-sm font-semibold">

          {configuration.title}

        </p>

        <p className="text-sm leading-relaxed text-muted-foreground">

          {configuration.description}

        </p>

      </div>

    </div>

  );
}