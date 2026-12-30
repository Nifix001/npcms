"use client";

import { useState } from "react";

import {
  Sidebar,
} from "@/components/layout/sidebar";

import {
  Header,
} from "@/components/layout/header";

import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";

import { cn } from "@/lib/utils";

import type {
  AdminProfile,
} from "@/types/auth.types";

import type {
  PlatformIdentity,
} from "@/features/settings/types/general-settings-form.types";

import {
  useAdministratorPreferences,
} from "@/features/settings/providers/administrator-preferences-provider";

interface DashboardShellProps {
  children: React.ReactNode;

  admin: AdminProfile;

  identity: PlatformIdentity;
}

export function DashboardShell({
  children,
  admin,
  identity,
}: DashboardShellProps) {
  const [mobileOpen, setMobileOpen] =
    useState(false);

  const {
    record,
    isSaving,
    hasConflict,
    savePreferences,
    refreshPreferences,
  } = useAdministratorPreferences();

  const collapsed =
    record.sidebarCollapsed;

  async function toggleSidebar() {
    if (isSaving) return;

    if (hasConflict) {
      await refreshPreferences();
      return;
    }

    await savePreferences({
      sidebarCollapsed: !collapsed,
    });
  }

  return (
    <div className="flex h-dvh overflow-hidden bg-background">
      {/* Desktop sidebar */}

      <div
        className={cn(
          "hidden shrink-0 overflow-hidden border-r transition-[width] duration-300 ease-in-out motion-reduce:transition-none lg:block",

          collapsed
            ? "w-19"
            : "w-65"
        )}
      >
        <Sidebar
          admin={admin}
          identity={identity}
          collapsed={collapsed}
        />
      </div>

      {/* Mobile sidebar */}

      <Sheet
        open={mobileOpen}
        onOpenChange={setMobileOpen}
      >
        <SheetContent
          side="left"
          className="w-70 gap-0 p-0"
        >
          <SheetTitle className="sr-only">
            Dashboard navigation
          </SheetTitle>

          <SheetDescription className="sr-only">
            Navigate between {identity.shortName}
            {" "}administration modules.
          </SheetDescription>

          <Sidebar
            admin={admin}
            identity={identity}
            onNavigate={() =>
              setMobileOpen(false)
            }
          />
        </SheetContent>
      </Sheet>

      {/* Main workspace */}

      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <Header
          admin={admin}
          collapsed={collapsed}
          onToggleSidebar={() =>
            void toggleSidebar()
          }
          onOpenMobile={() =>
            setMobileOpen(true)
          }
        />

        <main className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[1800px] p-4 sm:p-6 lg:p-8">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}