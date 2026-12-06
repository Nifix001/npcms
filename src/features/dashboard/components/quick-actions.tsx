"use client";

import Link from "next/link";

import {
  UserPlus,
  FileSpreadsheet,
  Images,
  Download,
  ShieldCheck,
  Fingerprint,
  ArrowRight,
} from "lucide-react";

import { useAdmin } from "@/providers/admin-provider";

export function QuickActions() {
  const { isStateAdmin } = useAdmin();

  const actions = [
    {
      title: "Register Participant",
      description: "Create a new participant record",
      icon: UserPlus,
      href: "/participants/new",
    },
    {
      title: "Bulk Registration",
      description: "Import Excel or CSV records",
      icon: FileSpreadsheet,
      href: "/bulk-upload",
    },
    {
      title: "Upload Photographs",
      description: "Individual or bulk ZIP upload",
      icon: Images,
      href: "/photo-uploads",
    },
    {
      title: isStateAdmin
        ? "Review Participants"
        : "Monitor Verification",
      description: isStateAdmin
        ? "Review pending participant applications"
        : "Monitor state verification activities",
      icon: ShieldCheck,
      href: "/verification",
    },
    {
      title: "Biometric Management",
      description: "Manage fingerprint enrolment",
      icon: Fingerprint,
      href: "/biometrics",
    },
    {
      title: "Export Records",
      description: "Download participant reports",
      icon: Download,
      href: "/exports",
    },
  ];

  return (
    <section>
      <div className="mb-4">
        <h2 className="text-lg font-semibold">
          Quick Actions
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          Frequently used administrative operations.
        </p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {actions.map((action) => {
          const Icon = action.icon;

          return (
            <Link
              key={action.title}
              href={action.href}
              className="group flex items-center gap-3 rounded-xl border bg-card p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:bg-accent/20 hover:shadow-sm"
            >
              <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <Icon className="size-5" />
              </div>

              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold">
                  {action.title}
                </h3>

                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  {action.description}
                </p>
              </div>

              <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
