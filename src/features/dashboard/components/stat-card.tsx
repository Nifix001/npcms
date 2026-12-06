"use client";

import { motion } from "motion/react";
import type { LucideIcon } from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: number;
  description: string;
  icon: LucideIcon;
  variant?: "green" | "blue" | "amber" | "red" | "purple";
  index?: number;
}

const variants = {
  green: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  blue: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  red: "bg-red-500/10 text-red-600 dark:text-red-400",
  purple: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
};

export function StatCard({
  title,
  value,
  description,
  icon: Icon,
  variant = "green",
  index = 0,
}: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.3,
        delay: index * 0.06,
      }}
      className="h-full"
    >
      <Card className="h-full gap-0 py-0 shadow-none">
        <CardContent className="p-5">
          <div
            className={cn(
              "flex size-11 items-center justify-center rounded-xl",
              variants[variant]
            )}
          >
            <Icon className="size-5" />
          </div>

          <p className="mt-5 text-sm font-medium text-muted-foreground">
            {title}
          </p>

          <h3 className="mt-2 text-3xl font-bold tracking-tight tabular-nums">
            {value.toLocaleString("en-NG")}
          </h3>

          <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        </CardContent>
      </Card>
    </motion.div>
  );
}
