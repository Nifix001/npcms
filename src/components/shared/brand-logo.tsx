import { Trophy } from "lucide-react";

import { cn } from "@/lib/utils";

import type {
  PlatformIdentity,
} from "@/features/settings/types/general-settings-form.types";

interface BrandLogoProps {
  collapsed?: boolean;
  className?: string;
  identity?: PlatformIdentity;
}

export function BrandLogo({
  collapsed = false,
  className,
  identity,
}: BrandLogoProps) {
  const platformName =
    identity?.name ??
    "National Principal Cup Management System";

  const shortName =
    identity?.shortName ?? "NPCMS";

  const organizationName =
    identity?.organizationName ??
    "National Principal Cup";

  const subtitle = identity
    ? identity.championshipYear
      ? `Championship ${identity.championshipYear}`
      : organizationName
    : "Championship 2027";

  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-3",
        className
      )}
      title={platformName}
    >
      <div
        className={cn(
          "flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-xl",
          identity?.logoUrl
            ? "border bg-white p-1"
            : "bg-primary text-primary-foreground"
        )}
        style={
          !identity?.logoUrl &&
          identity?.primaryColor
            ? {
                backgroundColor:
                  identity.primaryColor,
                color: "#ffffff",
              }
            : undefined
        }
      >
        {identity?.logoUrl ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={identity.logoUrl}
            alt={`${shortName} logo`}
            className="size-full object-contain"
          />
        ) : (
          <Trophy
            className="size-6"
            aria-hidden="true"
          />
        )}
      </div>

      {!collapsed && (
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold tracking-tight">
            {shortName}
          </h1>

          <p className="truncate text-[11px] text-muted-foreground">
            {subtitle}
          </p>
        </div>
      )}
    </div>
  );
}