
"use client";

import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

import type {
  DashboardStats,
} from "../types/dashboard.types";

interface VerificationChartProps {
  stats: DashboardStats;
}

export function VerificationChart({
  stats,
}: VerificationChartProps) {
  const data = [
    {
      name: "Verified",
      value: stats.verifiedParticipants,
      color: "#16A34A",
    },
    {
      name: "Pending",
      value: stats.pendingParticipants,
      color: "#F59E0B",
    },
    {
      name: "Rejected",
      value: stats.rejectedParticipants,
      color: "#EF4444",
    },
  ];

  const percentage = stats.totalParticipants
    ? Math.round(
        (stats.verifiedParticipants /
          stats.totalParticipants) *
          100
      )
    : 0;

  return (
    <Card className="min-w-0 shadow-none">
      <CardHeader>
        <CardTitle className="text-base">
          Verification Status
        </CardTitle>

        <CardDescription>
          Participant verification breakdown
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="relative h-52.5">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                dataKey="value"
                nameKey="name"
                innerRadius={65}
                outerRadius={90}
                paddingAngle={3}
                stroke="none"
                animationDuration={600}
              >
                {data.map((item) => (
                  <Cell
                    key={item.name}
                    fill={item.color}
                  />
                ))}
              </Pie>

              <Tooltip
                contentStyle={{
                  backgroundColor: "var(--card)",
                  borderColor: "var(--border)",
                  borderRadius: "8px",
                  color: "var(--foreground)",
                  fontSize: "12px",
                }}
              />
            </PieChart>
          </ResponsiveContainer>

          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-3xl font-bold">
              {percentage}%
            </span>

            <span className="text-xs text-muted-foreground">
              Verified
            </span>
          </div>
        </div>

        <div className="mt-4 space-y-4">
          {data.map((item) => (
            <div
              key={item.name}
              className="flex items-center justify-between"
            >
              <div className="flex items-center gap-2">
                <span
                  className="size-2.5 rounded-full"
                  style={{
                    backgroundColor: item.color,
                  }}
                />

                <span className="text-sm text-muted-foreground">
                  {item.name}
                </span>
              </div>

              <span className="text-sm font-semibold tabular-nums">
                {item.value.toLocaleString("en-NG")}
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
