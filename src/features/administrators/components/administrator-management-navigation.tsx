"use client";

import Link from "next/link";

import { usePathname } from "next/navigation";

import {
  Users,
  UserPlus,
  History,
  UserRound,
} from "lucide-react";

import type {
  AdminRole,
} from "@/types/auth.types";

interface AdministratorManagementNavigationProps {
  role: AdminRole;
}

export function AdministratorManagementNavigation({
  role,
}: AdministratorManagementNavigationProps) {

  const pathname = usePathname();

  const canInvite =
    role === "SUPER_ADMIN" ||
    role === "NATIONAL_ADMIN";

  const navigation = [
    {
      label: "Administrators",
      href: "/administrators",
      icon: Users,
      visible: true,
    },
    {
      label: "Invite administrator",
      href: "/administrators/invite",
      icon: UserPlus,
      visible: canInvite,
    },
    {
      label: "Activity history",
      href: "/administrators/activity",
      icon: History,
      visible: true,
    },
    {
      label: "My profile",
      href: "/profile",
      icon: UserRound,
      visible: true,
    },
  ];

  return (

    <nav
      aria-label="Administrator management navigation"
      className="overflow-x-auto rounded-lg border bg-card p-2"
    >

      <div className="flex min-w-max items-center gap-2">

        {navigation
          .filter((item) => item.visible)
          .map((item) => {

            const Icon = item.icon;

            const isActive =
              pathname === item.href ||
              (
                item.href === "/administrators" &&
                /^\/administrators\/[^/]+\/(assignment|status)$/.test(
                  pathname
                )
              );

            return (

              <Link
                key={item.href}
                href={item.href}
                aria-current={
                  isActive ? "page" : undefined
                }
                className={[
                  "inline-flex items-center gap-2",
                  "whitespace-nowrap rounded-md",
                  "px-4 py-2.5 text-sm font-medium",
                  "transition-colors",
                  "focus-visible:outline-none",
                  "focus-visible:ring-2",
                  "focus-visible:ring-ring",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                ].join(" ")}
              >

                <Icon className="size-4 shrink-0" />

                {item.label}

              </Link>

            );

          })}

      </div>

    </nav>

  );
}