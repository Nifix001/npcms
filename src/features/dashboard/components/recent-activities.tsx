
import {
  UserPlus,
  ShieldCheck,
  Fingerprint,
  FileSpreadsheet,
  FileCheck,
  Download,
  type LucideIcon,
} from "lucide-react";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

import type {
  ActivityType,
  DashboardActivity,
} from "../types/dashboard.types";

const activityIcons: Record<
  ActivityType,
  LucideIcon
> = {
  REGISTRATION: UserPlus,
  VERIFICATION: ShieldCheck,
  BIOMETRIC: Fingerprint,
  IMPORT: FileSpreadsheet,
  DOCUMENT: FileCheck,
  EXPORT: Download,
};

interface RecentActivitiesProps {
  data: DashboardActivity[];
}

export function RecentActivities({
  data,
}: RecentActivitiesProps) {
  return (
    <Card className="shadow-none">
      <CardHeader>
        <CardTitle className="text-base">
          Recent Activities
        </CardTitle>

        <CardDescription>
          Latest administrative operations
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="space-y-5">
          {data.map((activity, index) => {
            const Icon = activityIcons[activity.type];

            return (
              <div
                key={activity.id}
                className="relative flex gap-3"
              >
                {index !== data.length - 1 && (
                  <div className="absolute left-4.25 top-9 h-full w-px bg-border" />
                )}

                <div className="relative z-10 flex size-9 shrink-0 items-center justify-center rounded-full bg-accent text-accent-foreground">
                  <Icon className="size-4" />
                </div>

                <div className="min-w-0 flex-1 pb-2">
                  <h3 className="text-sm font-medium">
                    {activity.title}
                  </h3>

                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {activity.description}
                  </p>

                  <p className="mt-2 text-[10px] text-muted-foreground">
                    {new Intl.DateTimeFormat("en-NG", {
                      dateStyle: "medium",
                      timeStyle: "short",
                      timeZone: "Africa/Lagos",
                    }).format(new Date(activity.timestamp))}
                  </p>
                </div>
              </div>
            );
          })}

          {!data.length && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              No recent activities.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
