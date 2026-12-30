"use client";

import {
  Moon,
  Sun,
  Monitor,
} from "lucide-react";

import { useTheme } from "next-themes";

import {
  Button,
} from "@/components/ui/button";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import {
  useOptionalAdministratorPreferences,
} from "@/features/settings/providers/administrator-preferences-provider";

import type {
  AdministratorTheme,
} from "@/features/settings/types/administrator-preferences.types";

export function ThemeToggle() {
  const { setTheme } = useTheme();

  const preferences =
    useOptionalAdministratorPreferences();

  async function changeTheme(
    theme: AdministratorTheme
  ) {
    // Public pages and the login page do not
    // have an authenticated preferences provider.

    if (!preferences) {
      setTheme(theme);
      return;
    }

    if (preferences.isSaving) {
      return;
    }

    if (preferences.hasConflict) {
      await preferences.refreshPreferences();
      return;
    }

    await preferences.savePreferences({
      theme,
    });
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon"
            className="relative rounded-lg"
            disabled={
              preferences?.isSaving
            }
          />
        }
      >
        <Sun className="size-4 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />

        <Moon className="absolute size-4 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />

        <span className="sr-only">
          Toggle theme
        </span>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end">
        <DropdownMenuItem
          onClick={() =>
            void changeTheme("light")
          }
        >
          <Sun className="mr-2 size-4" />

          Light
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() =>
            void changeTheme("dark")
          }
        >
          <Moon className="mr-2 size-4" />

          Dark
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() =>
            void changeTheme("system")
          }
        >
          <Monitor className="mr-2 size-4" />

          System
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}