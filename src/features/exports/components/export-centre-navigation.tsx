"use client";

import {
  LayoutDashboard,
  FilePlus2,
  History,
} from "lucide-react";

export type ExportCentreTab =
  | "overview"
  | "generate"
  | "history";

interface Props {
  activeTab: ExportCentreTab;
  canCreate: boolean;
  onChange: (
    tab: ExportCentreTab
  ) => void;
}

export function ExportCentreNavigation({
  activeTab,
  canCreate,
  onChange,
}: Props) {
  const tabs = [
    {
      value: "overview" as const,
      label: "Overview",
      icon: LayoutDashboard,
      visible: true,
    },
    {
      value: "generate" as const,
      label: "Generate Report",
      icon: FilePlus2,
      visible: canCreate,
    },
    {
      value: "history" as const,
      label: "Export History",
      icon: History,
      visible: true,
    },
  ];

  return (
    <nav
      aria-label="Export Centre navigation"
      className="flex gap-1 overflow-x-auto rounded-xl border bg-muted/40 p-1.5"
    >
      {tabs
        .filter((tab) => tab.visible)
        .map((tab) => {
          const Icon = tab.icon;

          const active =
            activeTab === tab.value;

          return (
            <button
              key={tab.value}
              type="button"
              aria-current={
                active ? "page" : undefined
              }
              onClick={() =>
                onChange(tab.value)
              }
              className={`flex shrink-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                active
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:bg-background/60 hover:text-foreground"
              }`}
            >
              <Icon className="size-4 shrink-0" />

              <span>{tab.label}</span>
            </button>
          );
        })}
    </nav>
  );
}