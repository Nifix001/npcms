
"use client";

import { motion } from "motion/react";
import {
  Users,
  School,
  ShieldCheck,
  Clock,
  ArrowUpRight,
  UserPlus,
  FileSpreadsheet,
  Images,
  Download,
  ArrowRight,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

const stats = [
  {
    title: "Total Participants",
    value: "12,480",
    description: "Registered participants",
    icon: Users,
    color: "text-emerald-600 dark:text-emerald-400",
    background: "bg-emerald-500/10",
  },
  {
    title: "Registered Schools",
    value: "624",
    description: "Participating schools",
    icon: School,
    color: "text-blue-600 dark:text-blue-400",
    background: "bg-blue-500/10",
  },
  {
    title: "Verified Participants",
    value: "8,986",
    description: "Approved by state administrators",
    icon: ShieldCheck,
    color: "text-green-600 dark:text-green-400",
    background: "bg-green-500/10",
  },
  {
    title: "Pending Verification",
    value: "3,494",
    description: "Awaiting state review",
    icon: Clock,
    color: "text-amber-600 dark:text-amber-400",
    background: "bg-amber-500/10",
  },
];

const quickActions = [
  {
    title: "Register Participant",
    description: "Create an individual participant record",
    icon: UserPlus,
  },
  {
    title: "Bulk Registration",
    description: "Import participants using Excel or CSV",
    icon: FileSpreadsheet,
  },
  {
    title: "Upload Photographs",
    description: "Manage individual and bulk passport photos",
    icon: Images,
  },
  {
    title: "Export Records",
    description: "Download participant registration reports",
    icon: Download,
  },
];

export default function DashboardPage() {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-8"
    >

      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Dashboard Overview
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            Monitor participant registration and verification
            activities.
          </p>
        </div>

        <Button
          onClick={() =>
            toast.info("Participant registration coming soon")
          }
        >
          <UserPlus className="mr-2 size-4" />
          Register Participant
        </Button>
      </div>

      {/* Welcome banner */}
      <div className="relative overflow-hidden rounded-xl bg-[#064E3B] p-6 text-white sm:p-8">

        <div className="absolute -right-12 -top-24 size-64 rounded-full border border-white/10" />

        <div className="absolute -bottom-40 right-12 size-80 rounded-full border border-white/10" />

        <div className="relative z-10">
          <p className="text-xs font-medium uppercase tracking-widest text-emerald-200">
            National Principal Cup 2027
          </p>

          <h2 className="mt-3 text-2xl font-semibold">
            Welcome to NPCMS
          </h2>

          <p className="mt-2 max-w-xl text-sm leading-relaxed text-emerald-100/80">
            Manage school athlete registrations, monitor
            verification progress and coordinate participant
            information across your workspace.
          </p>
        </div>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.title}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.3,
                delay: index * 0.07,
              }}
            >
              <Card className="h-full shadow-none">
                <CardContent className="p-5">
                  <div className="flex items-center justify-between">
                    <div
                      className={`flex size-11 items-center justify-center rounded-lg ${stat.background}`}
                    >
                      <Icon className={`size-5 ${stat.color}`} />
                    </div>

                    <ArrowUpRight className="size-4 text-muted-foreground" />
                  </div>

                  <p className="mt-5 text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </p>

                  <h3 className="mt-2 text-3xl font-bold tracking-tight">
                    {stat.value}
                  </h3>

                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                    {stat.description}
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      {/* Quick actions */}
      <section>
        <h2 className="text-lg font-semibold">Quick Actions</h2>

        <p className="mt-1 text-sm text-muted-foreground">
          Frequently used administrative operations.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {quickActions.map((action) => {
            const Icon = action.icon;

            return (
              <button
                key={action.title}
                onClick={() =>
                  toast.info(`${action.title} coming soon`)
                }
                className="group flex items-center gap-4 rounded-xl border bg-card p-5 text-left transition-colors hover:border-primary/50 hover:bg-accent/30"
              >
                <div className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <Icon className="size-5" />
                </div>

                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold">
                    {action.title}
                  </h3>

                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    {action.description}
                  </p>
                </div>

                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1" />
              </button>
            );
          })}
        </div>
      </section>

      <p className="text-xs text-muted-foreground">
        Development preview — all statistics are illustrative.
      </p>
    </motion.div>
  );
}
