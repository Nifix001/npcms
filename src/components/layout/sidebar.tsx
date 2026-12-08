"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
// import { toast } from "sonner";

import { cn } from "@/lib/utils";
import { navigationGroups } from "@/constants/navigation";
import { BrandLogo } from "@/components/shared/brand-logo";
import {
  ADMIN_ROLE_LABELS,
  type AdminProfile,
} from "@/types/auth.types";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import {
  useLogout,
} from "@/features/auth/hooks/use-logout";

import {
  usePermissions,
} from "@/features/authorization/hooks/use-permissions";

interface SidebarProps {
  admin: AdminProfile;
  collapsed?: boolean;
  onNavigate?: () => void;
}

export function Sidebar({
  admin,
  collapsed = false,
  onNavigate,
}: SidebarProps) {
  const pathname = usePathname();

  const {
    logout,
    isLoggingOut,
  } = useLogout();

  const { can } = usePermissions();

  const visibleNavigation = navigationGroups
    .map((group) => ({
      ...group,

      items: group.items.filter((item) =>
        can(item.permission)
      ),
    }))
    .filter((group) => group.items.length > 0);

  return (
    <TooltipProvider>
      <aside className="flex h-full min-h-0 flex-col bg-sidebar text-sidebar-foreground">

        {/* Logo */}
        <div
          className={cn(
            "flex h-20 shrink-0 items-center border-b px-5",
            collapsed && "justify-center px-0"
          )}
        >
          <BrandLogo collapsed={collapsed} />
        </div>

        {/* Workspace */}
        {!collapsed && (
          <div className="mx-4 mt-5 rounded-lg border bg-background p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
              Current workspace
            </p>

            <p className="mt-1 truncate text-sm font-semibold">
              {admin.stateName || "National Headquarters"}
            </p>

            <p className="mt-1 text-xs text-muted-foreground">
              {ADMIN_ROLE_LABELS[admin.role]}
            </p>
          </div>
        )}

        {/* Navigation */}
        <nav className="min-h-0 flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {visibleNavigation.map((group) => {
            // const items = group.items.filter(
            //   (item) =>
            //     !item.roles || item.roles.includes(admin.role)
            // );

            // if (!items.length) return null;

            return (
              <div key={group.title}>
                {!collapsed && (
                  <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {group.title}
                  </p>
                )}

                <div className="space-y-1">
                  {group.items.map((item) => {
                    const isActive =
                      item.href === "/dashboard"
                        ? pathname === item.href
                        : pathname === item.href ||
                          pathname.startsWith(`${item.href}/`);

                    const Icon = item.icon;

                    const link = (
                      <Link
                        href={item.href}
                        onClick={onNavigate}
                        aria-current={isActive ? "page" : undefined}
                        aria-label={item.title}
                        className={cn(
                          "group flex h-10 items-center gap-3 rounded-lg px-3 text-[13px] font-medium transition-colors",
                          collapsed && "justify-center px-0",
                          isActive
                            ? "bg-accent text-accent-foreground"
                            : "hover:bg-muted hover:text-foreground"
                        )}
                      >
                        <Icon className="size-4.5 shrink-0" />

                        {!collapsed && (
                          <span className="truncate">
                            {item.title}
                          </span>
                        )}

                        {isActive && !collapsed && (
                          <span className="ml-auto size-1.5 rounded-full bg-primary" />
                        )}
                      </Link>
                    );

                    return collapsed ? (
                      <Tooltip key={item.href}>
                        <TooltipTrigger>
                          {link}
                        </TooltipTrigger>

                        <TooltipContent side="right">
                          {item.title}
                        </TooltipContent>
                      </Tooltip>
                    ) : (
                      <div key={item.href}>{link}</div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="shrink-0 border-t p-3">
          <button
            type="button"
            aria-label="Sign out"
            // onClick={() =>
            //   toast.info("Authentication is not connected yet.")
            // }
            onClick={logout}
            disabled={isLoggingOut}
            className={cn(
              "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive",
              collapsed && "justify-center px-0"
            )}
          >
            <LogOut className="size-4.5 shrink-0" />
            {!collapsed && <span>Sign out</span>}
          </button>

          {!collapsed && (
            <p className="mt-3 px-3 text-[10px] text-muted-foreground">
              NPCMS · Version 1.0.0
            </p>
          )}
        </div>
      </aside>
    </TooltipProvider>
  );
}
