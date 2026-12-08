
"use client";

import { useState } from "react";
import { motion, MotionConfig } from "motion/react";

import {
  Users,
  School,
  ShieldCheck,
  Clock,
  AlertCircle,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import { useAdmin } from "@/providers/admin-provider";
import { getStateName } from "@/constants/states";

import { buildDashboardData } from "../data/live-dashboard";
import { useNPCMSStore } from "@/stores/npcms-store";
import { useParticipants } from "@/features/participants/hooks/use-participants";

import { DashboardFilters } from "./dashboard-filters";
import { WelcomeBanner } from "./welcome-banner";
import { StatCard } from "./stat-card";
import { RegistrationChart } from "./registration-chart";
import { VerificationChart } from "./verification-chart";
import { BiometricOverview } from "./biometric-overview";
import { RegistrationTable } from "./registration-table";
import { RecentParticipants } from "./recent-participants";
import { RecentActivities } from "./recent-activities";
import { QuickActions } from "./quick-actions";

import { useSchools } from "@/features/schools/hooks/use-schools";
import { useCurrentEdition } from "@/features/participants/hooks/use-participant-queries";
import { useDashboardStats } from "../hooks/use-dashboard-stats";
import type { DashboardStats } from "../types/dashboard.types";
import { useStates } from "@/features/states/hooks/use-states";

const EMPTY_STATS: DashboardStats = {
  totalParticipants: 0,
  totalSchools: 0,
  verifiedParticipants: 0,
  pendingParticipants: 0,
  rejectedParticipants: 0,
};

export function DashboardOverview() {
  const {
    admin,
    isNationalAdmin,
    isStateAdmin,
  } = useAdmin();

  const { data: edition } = useCurrentEdition();
  const { data: states = [] } = useStates();

  const [selectedState, setSelectedState] =
    useState("all");

  const participants = useParticipants();
  const schools = useSchools();

  const activities = useNPCMSStore(
    (state) => state.activities
  );

  // State administrators must always use their
  // assigned state, regardless of filter state.
  const effectiveState = isStateAdmin
    ? admin.stateId
    : selectedState;

  // Resolve the selected state UUID before calling hooks.
  // An empty string means the UUID is not yet available
  // or the state administrator has no valid assignment.
  const selectedStateUuid = isStateAdmin
    ? admin.stateUuid ?? ""
    : selectedState === "all"
      ? null
      : states.find(
          (state) => state.code === selectedState
        )?.id ?? "";

  // Always call this hook before any conditional return.
  const { data: liveStats } = useDashboardStats(
    edition?.id ?? "",
    selectedStateUuid
  );

  const stats = liveStats ?? EMPTY_STATS;

  // State assignment validation.
  if (
    !effectiveState ||
    (effectiveState !== "all" &&
      !getStateName(effectiveState)) ||
    (isStateAdmin && effectiveState === "all")
  ) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-5">
        <AlertCircle className="size-5 text-destructive" />

        <div>
          <h2 className="font-semibold">
            Workspace unavailable
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            Your administrator account does not have a valid
            state assignment.
          </p>
        </div>
      </div>
    );
  }

  const data = buildDashboardData(
    participants,
    activities,
    effectiveState,
    schools
  );

  const isNationalOverview =
    isNationalAdmin && effectiveState === "all";

  const workspaceName = isNationalOverview
    ? "National"
    : getStateName(effectiveState);

  const statCards = [
    {
      title: "Total Participants",
      value: stats.totalParticipants,
      description: "Registered school athletes",
      icon: Users,
      variant: "green" as const,
    },
    {
      title: "Registered Schools",
      value: stats.totalSchools,
      description: "Participating schools",
      icon: School,
      variant: "blue" as const,
    },
    {
      title: "Verified Participants",
      value: stats.verifiedParticipants,
      description: "Approved by state administrators",
      icon: ShieldCheck,
      variant: "green" as const,
    },
    {
      title: "Pending Verification",
      value: stats.pendingParticipants,
      description: "Awaiting state administrator review",
      icon: Clock,
      variant: "amber" as const,
    },
  ];

  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="space-y-7"
      >
        {/* Page heading */}
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              {workspaceName} Overview
            </h1>

            <p className="mt-2 text-sm text-muted-foreground">
              Monitor registration, verification and biometric
              enrolment activities.
            </p>
          </div>

          <DashboardFilters
            selectedState={effectiveState}
            onStateChange={setSelectedState}
          />
        </div>

        {/* Selected jurisdiction indicator */}
        {isNationalAdmin && !isNationalOverview && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-accent/40 px-4 py-3">
            <p className="text-sm">
              Viewing statistics for{" "}
              <span className="font-semibold">
                {workspaceName}
              </span>
            </p>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedState("all")}
            >
              Return to national overview
            </Button>
          </div>
        )}

        {/* Welcome banner */}
        <WelcomeBanner />

        {/* Statistics */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {statCards.map((stat, index) => (
            <StatCard
              key={stat.title}
              {...stat}
              index={index}
            />
          ))}
        </div>

        {/* Registration and verification analytics */}
        <div className="grid gap-5 xl:grid-cols-3">
          <div className="min-w-0 xl:col-span-2">
            <RegistrationChart data={data.trends} />
          </div>

          <VerificationChart stats={stats} />
        </div>

        {/* Quick actions */}
        <QuickActions />

        {/* State or school registration table */}
        <RegistrationTable
          key={effectiveState}
          data={data.registrationSummary}
          mode={isNationalOverview ? "state" : "school"}
          onSelectState={
            isNationalAdmin
              ? setSelectedState
              : undefined
          }
        />

        {/* Biometric statistics and activities */}
        <div className="grid gap-5 lg:grid-cols-2">
          <BiometricOverview data={data.biometrics} />

          <RecentActivities
            data={data.recentActivities}
          />
        </div>

        {/* Recent participant registrations */}
        <RecentParticipants
          data={data.recentParticipants}
          showState={isNationalOverview}
        />

        {/* Development notice */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <AlertCircle className="size-3.5" />

          Development preview — all participant records and
          statistics are fictional.
        </div>
      </motion.div>
    </MotionConfig>
  );
}
