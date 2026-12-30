import { Trophy } from "lucide-react";

import type {
  PlatformIdentity as PlatformIdentityData,
} from "../types/general-settings-form.types";

interface PlatformIdentityProps {
  identity: PlatformIdentityData;
  compact?: boolean;
  showOrganization?: boolean;
}

export function PlatformIdentity({
  identity,
  compact = false,
  showOrganization = true,
}: PlatformIdentityProps) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Trophy className="size-5" />
      </div>

      {!compact && (
        <div className="min-w-0">
          <p
            className="truncate text-sm font-bold"
            title={identity.name}
          >
            {identity.shortName}
          </p>

          {showOrganization && (
            <p
              className="truncate text-xs text-muted-foreground"
              title={identity.organizationName}
            >
              {identity.organizationName}
            </p>
          )}
        </div>
      )}
    </div>
  );
}