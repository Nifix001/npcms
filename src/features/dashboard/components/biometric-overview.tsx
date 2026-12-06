
"use client";

import { Fingerprint } from "lucide-react";
import { motion } from "motion/react";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

import type {
  BiometricStats,
} from "../types/dashboard.types";

interface BiometricOverviewProps {
  data: BiometricStats;
}

export function BiometricOverview({
  data,
}: BiometricOverviewProps) {
  const total =
    data.enrolled +
    data.partial +
    data.exempted +
    data.notEnrolled;

  const items = [
    {
      title: "Fully Enrolled",
      description: "Both thumbprints captured",
      value: data.enrolled,
      color: "#16A34A",
    },
    {
      title: "Partially Enrolled",
      description: "One thumbprint captured",
      value: data.partial,
      color: "#3B82F6",
    },
    {
      title: "Approved Exemptions",
      description: "Documented and approved exemptions",
      value: data.exempted,
      color: "#8B5CF6",
    },
    {
      title: "Not Enrolled",
      description: "Awaiting biometric registration",
      value: data.notEnrolled,
      color: "#F59E0B",
    },
  ];

  return (
    <Card className="shadow-none">
      <CardHeader>
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <Fingerprint className="size-5" />
          </div>

          <div>
            <CardTitle className="text-base">
              Biometric Enrolment
            </CardTitle>

            <CardDescription className="mt-1">
              Participant fingerprint registration
            </CardDescription>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {items.map((item) => {
          const percentage = total
            ? (item.value / total) * 100
            : 0;

          return (
            <div key={item.title}>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-sm font-medium">
                  {item.title}
                </span>

                <span className="text-sm font-semibold tabular-nums">
                  {item.value.toLocaleString("en-NG")}
                  {" "}
                  <span className="font-normal text-muted-foreground">
                    ({percentage.toFixed(1)}%)
                  </span>
                </span>
              </div>

              <div
                role="progressbar"
                aria-label={item.title}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Math.round(percentage)}
                className="h-2 overflow-hidden rounded-full bg-muted"
              >
                <motion.div
                  initial={{ width: 0 }}
                  animate={{
                    width: `${percentage}%`,
                  }}
                  transition={{ duration: 0.6 }}
                  className="h-full rounded-full"
                  style={{
                    backgroundColor: item.color,
                  }}
                />
              </div>

              <p className="mt-2 text-xs text-muted-foreground">
                {item.description}
              </p>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
