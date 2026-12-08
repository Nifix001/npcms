"use client";

import { usePathname } from "next/navigation";
import {
  Bell,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  ChevronDown,
  UserRound,
  Settings,
  LogOut,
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
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { ThemeToggle } from "@/components/shared/theme-toggle";
import { navigationGroups } from "@/constants/navigation";

import {
  useLogout,
} from "@/features/auth/hooks/use-logout";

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

  const {
    logout,
    isLoggingOut,
  } = useLogout();

  const currentPage = navigationGroups
    .flatMap((group) => group.items)
    .filter(
      (item) =>
        pathname === item.href ||
        pathname.startsWith(`${item.href}/`)
    )
    .sort((a, b) => b.href.length - a.href.length)[0];

  const initials = admin.fullName
    .split(" ")
    .slice(0, 2)
    .map((name) => name[0])
    .join("")
    .toUpperCase();

  return (
    <header className="flex h-20 shrink-0 items-center justify-between gap-3 border-b bg-card px-4 md:px-6">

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
          aria-label="Toggle sidebar"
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

      <div className="flex items-center gap-2 sm:gap-4">

        <div className="hidden rounded-full bg-accent px-3 py-1.5 text-xs font-medium text-accent-foreground xl:block">
          2027 Championship
        </div>

        <ThemeToggle />

        <Button
          variant="ghost"
          size="icon"
          aria-label="Notifications"
          onClick={() => toast.info("No new notifications")}
        >
          <Bell className="size-5" />
        </Button>

        <div className="hidden h-8 w-px bg-border sm:block" />

        <DropdownMenu>
          <DropdownMenuTrigger render={<button className="flex items-center gap-3 rounded-lg p-1 text-left"/>}>

              <Avatar className="size-9">
                <AvatarImage src={admin.avatarUrl} />

                <AvatarFallback className="bg-accent font-semibold text-accent-foreground">
                  {initials}
                </AvatarFallback>
              </Avatar>

              <div className="hidden md:block">
                <p className="text-sm font-semibold">
                  {admin.fullName}
                </p>

                <p className="text-[11px] text-muted-foreground">
                  {ADMIN_ROLE_LABELS[admin.role]}
                </p>
              </div>

              <ChevronDown className="hidden size-4 text-muted-foreground md:block" />
          </DropdownMenuTrigger>

          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>
              <p>{admin.fullName}</p>
              <p className="mt-1 truncate text-xs font-normal text-muted-foreground">
                {admin.email}
              </p>
            </DropdownMenuLabel>

            <DropdownMenuSeparator />

            <DropdownMenuItem
              onClick={() => toast.info("Profile coming soon")}
            >
              <UserRound className="mr-2 size-4" />
              My profile
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() => toast.info("Settings coming soon")}
            >
              <Settings className="mr-2 size-4" />
              Account settings
            </DropdownMenuItem>

            <DropdownMenuSeparator />

            {/* <DropdownMenuItem
              className="text-destructive"
              onClick={() =>
                toast.info("Authentication is not connected yet.")
              }
            >
              <LogOut className="mr-2 size-4" />
              Sign out
            </DropdownMenuItem> */}
            <DropdownMenuItem
              onSelect={() => {
                void logout();
              }}
              disabled={isLoggingOut}
              className="text-destructive"
            >
              <LogOut className="mr-2 size-4" />

              {isLoggingOut
                ? "Signing out..."
                : "Sign Out"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}
