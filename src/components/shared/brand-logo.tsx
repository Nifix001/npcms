
import { Trophy } from "lucide-react";
import { cn } from "@/lib/utils";

interface BrandLogoProps {
  collapsed?: boolean;
  className?: string;
}

export function BrandLogo({
  collapsed = false,
  className,
}: BrandLogoProps) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <Trophy className="size-6" />
      </div>

      {!collapsed && (
        <div className="whitespace-nowrap">
          <h1 className="text-lg font-bold tracking-tight">
            NPCMS
          </h1>

          <p className="text-[11px] text-muted-foreground">
            Championship 2027
          </p>
        </div>
      )}
    </div>
  );
}
