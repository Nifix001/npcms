"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  ChevronDown,
  ChevronRight,
  UserRound,
  Settings,
  LogOut,
  Loader2,
} from "lucide-react";

import { toast } from "sonner";

import { Button } from "@/components/ui/button";

import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { ThemeToggle } from "@/components/shared/theme-toggle";
import { navigationGroups } from "@/constants/navigation";

import { useLogout } from "@/features/auth/hooks/use-logout";

import {
  ADMIN_ROLE_LABELS,
  type AdminProfile,
} from "@/types/auth.types";

interface HeaderProps {
  admin: AdminProfile;
  collapsed: boolean;
  onToggleSidebar: () => void;
  onOpenMobile: () => void;
}

export function Header({
  admin,
  collapsed,
  onToggleSidebar,
  onOpenMobile,
}: HeaderProps) {
  const pathname = usePathname();

  const { logout, isLoggingOut } = useLogout();

  const currentPage = navigationGroups
    .flatMap((group) => group.items)
    .filter(
      (item) =>
        pathname === item.href ||
        pathname.startsWith(`${item.href}/`)
    )
    .sort(
      (a, b) => b.href.length - a.href.length
    )[0];

  const initials =
    admin.fullName
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((name) => name.charAt(0))
      .join("")
      .toUpperCase() || "AD";

  const roleLabel = ADMIN_ROLE_LABELS[admin.role];

  return (
    <header className="flex h-20 shrink-0 items-center justify-between gap-3 border-b bg-card px-4 md:px-6">
      {/* Navigation and page title */}
      <div className="flex min-w-0 items-center gap-3">
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden"
          aria-label="Open navigation"
          onClick={onOpenMobile}
        >
          <Menu className="size-5" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          className="hidden lg:inline-flex"
          aria-label={
            collapsed
              ? "Expand sidebar"
              : "Collapse sidebar"
          }
          onClick={onToggleSidebar}
        >
          {collapsed ? (
            <PanelLeftOpen className="size-5" />
          ) : (
            <PanelLeftClose className="size-5" />
          )}
        </Button>

        <div className="hidden h-7 w-px bg-border sm:block" />

        <div className="min-w-0">
          <p className="hidden text-xs text-muted-foreground sm:block">
            Dashboard
          </p>

          <h2 className="truncate text-sm font-semibold">
            {currentPage?.title || "Overview"}
          </h2>
        </div>
      </div>

      {/* Header actions */}
      <div className="flex shrink-0 items-center gap-2 sm:gap-4">
        {/* Championship badge */}
        <div className="hidden rounded-full bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground xl:block">
          2027 Championship
        </div>

        {/* Theme toggle */}
        <ThemeToggle />

        {/* Notifications */}
        <Button
          variant="ghost"
          size="icon"
          aria-label="Notifications"
          onClick={() =>
            toast.info("No new notifications")
          }
        >
          <Bell className="size-5" />
        </Button>

        <div className="hidden h-8 w-px bg-border sm:block" />

        {/* Administrator account dropdown */}
        <DropdownMenu>
          <DropdownMenuTrigger
            disabled={isLoggingOut}
            render={
              <button
                type="button"
                aria-label="Open account menu"
                className="flex items-center gap-2 rounded-lg p-1.5 text-left outline-none transition-colors hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50 data-popup-open:bg-accent sm:gap-3"
              />
            }
          >
            <Avatar className="size-9 shrink-0 border">
              <AvatarImage
                src={admin.avatarUrl}
                alt={admin.fullName}
              />

              <AvatarFallback className="bg-accent text-sm font-semibold text-accent-foreground">
                {initials}
              </AvatarFallback>
            </Avatar>

            <div className="hidden min-w-0 max-w-40 md:block">
              <p className="truncate text-sm font-semibold">
                {admin.fullName}
              </p>

              <p className="truncate text-[11px] text-muted-foreground">
                {roleLabel}
              </p>
            </div>

            <ChevronDown
              className="hidden size-4 shrink-0 text-muted-foreground md:block"
              aria-hidden="true"
            />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            side="bottom"
            sideOffset={10}
            className="w-72 max-w-[calc(100vw-2rem)] rounded-xl p-1.5 shadow-lg"
          >
            {/* Account information */}
            <DropdownMenuGroup>
              <DropdownMenuLabel className="p-3 font-normal">
                <div className="flex items-center gap-3">
                  <Avatar className="size-11 shrink-0 border">
                    <AvatarImage
                      src={admin.avatarUrl}
                      alt={admin.fullName}
                    />

                    <AvatarFallback className="bg-accent font-semibold text-accent-foreground">
                      {initials}
                    </AvatarFallback>
                  </Avatar>

                  <div className="min-w-0 flex-1 space-y-1">
                    <p
                      className="truncate text-sm font-semibold"
                      title={admin.fullName}
                    >
                      {admin.fullName}
                    </p>

                    <p
                      className="truncate text-xs text-muted-foreground"
                      title={admin.email}
                    >
                      {admin.email}
                    </p>
                  </div>
                </div>

                <div className="mt-3">
                  <span className="inline-flex rounded-md border bg-muted px-2 py-1 text-[10px] font-medium text-muted-foreground">
                    {roleLabel}
                  </span>
                </div>
              </DropdownMenuLabel>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            {/* Account navigation */}
            <DropdownMenuGroup>
              <DropdownMenuItem
                render={<Link href="/profile" />}
                className="cursor-pointer gap-3 rounded-md px-3 py-2.5"
              >
                <UserRound className="size-4 text-muted-foreground" />

                <span className="flex-1">
                  My profile
                </span>

                <ChevronRight className="size-3.5 text-muted-foreground" />
              </DropdownMenuItem>

              <DropdownMenuItem
                render={<Link href="/settings" />}
                className="cursor-pointer gap-3 rounded-md px-3 py-2.5"
              >
                <Settings className="size-4 text-muted-foreground" />

                <span className="flex-1">
                  Account settings
                </span>

                <ChevronRight className="size-3.5 text-muted-foreground" />
              </DropdownMenuItem>
            </DropdownMenuGroup>

            <DropdownMenuSeparator />

            {/* Sign out */}
            <DropdownMenuGroup>
              <DropdownMenuItem
                onClick={() => {
                  if (!isLoggingOut) {
                    void logout();
                  }
                }}
                disabled={isLoggingOut}
                className="cursor-pointer gap-3 rounded-md px-3 py-2.5 text-destructive focus:bg-destructive/10 focus:text-destructive"
              >
                {isLoggingOut ? (
                  <Loader2 className="size-4 animate-spin text-destructive" />
                ) : (
                  <LogOut className="size-4 text-destructive" />
                )}

                <span className="flex-1 font-medium">
                  {isLoggingOut
                    ? "Signing out..."
                    : "Sign out"}
                </span>
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}