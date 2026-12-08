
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

import { useCurrentEdition } from "@/features/participants/hooks/use-participant-queries";
import { useStates } from "@/features/states/hooks/use-states";

import { useDashboardOverview } from "../hooks/use-dashboard-overview";

import type {
  // DashboardStats,
  BiometricStats,
} from "../types/dashboard.types";

// const EMPTY_STATS: DashboardStats = {
//   totalParticipants: 0,
//   totalSchools: 0,
//   verifiedParticipants: 0,
//   pendingParticipants: 0,
//   rejectedParticipants: 0,
// };

const EMPTY_BIOMETRICS: BiometricStats = {
  enrolled: 0,
  partial: 0,
  exempted: 0,
  notEnrolled: 0,
};

export function DashboardOverview() {
  const {
    admin,
    isNationalAdmin,
    isStateAdmin,
  } = useAdmin();

  const {
    data: edition,
    isPending: editionLoading,
    isError: editionError,
  } = useCurrentEdition();

  const {
    data: states = [],
    isPending: statesLoading,
  } = useStates();

  const [selectedState, setSelectedState] =
    useState("all");

  // State administrators must always use their
  // assigned state.
  const effectiveState = isStateAdmin
    ? admin.stateId
    : selectedState;

  // Resolve state code to its database UUID.
  const selectedStateUuid: string | null = isStateAdmin
    ? admin.stateUuid ?? ""
    : selectedState === "all"
      ? null
      : states.find(
          (state) => state.code === selectedState
        )?.id ?? "";

  // All hooks must execute before conditional returns.
  const {
    data: dashboardData,
    isPending: dashboardLoading,
    isError: dashboardError,
    refetch,
  } = useDashboardOverview(
    edition?.id ?? "",
    selectedStateUuid
  );

  // Validate administrator jurisdiction.
  const invalidWorkspace =
    !effectiveState ||
    (
      effectiveState !== "all" &&
      !getStateName(effectiveState)
    ) ||
    (
      isStateAdmin &&
      (
        effectiveState === "all" ||
        !admin.stateUuid
      )
    );

  if (invalidWorkspace) {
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

  // Wait for required database context.
  if (
    editionLoading ||
    (isNationalAdmin && statesLoading)
  ) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <p className="text-sm text-muted-foreground">
          Loading dashboard...
        </p>
      </div>
    );
  }

  if (editionError || !edition?.id) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 p-5">
        <AlertCircle className="size-5 text-destructive" />

        <div>
          <h2 className="font-semibold">
            Championship edition unavailable
          </h2>

          <p className="mt-1 text-sm text-muted-foreground">
            No active championship edition could be retrieved.
            Check your championship edition configuration.
          </p>
        </div>
      </div>
    );
  }

  if (
    isNationalAdmin &&
    selectedState !== "all" &&
    !selectedStateUuid
  ) {
    return (
      <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-5">
        <h2 className="font-semibold">
          State unavailable
        </h2>

        <p className="mt-1 text-sm text-muted-foreground">
          The selected state could not be matched to an
          active database record.
        </p>

        <Button
          className="mt-3"
          size="sm"
          variant="outline"
          onClick={() => setSelectedState("all")}
        >
          Return to national overview
        </Button>
      </div>
    );
  }

  if (dashboardLoading) {
    return (
      <div className="flex min-h-64 items-center justify-center">
        <p className="text-sm text-muted-foreground">
          Loading live dashboard statistics...
        </p>
      </div>
    );
  }

  if (dashboardError || !dashboardData) {
    return (
      <div className="flex items-center justify-between gap-4 rounded-xl border border-destructive/30 bg-destructive/5 p-5">
        <div className="flex items-center gap-3">
          <AlertCircle className="size-5 text-destructive" />

          <div>
            <h2 className="font-semibold">
              Dashboard data unavailable
            </h2>

            <p className="mt-1 text-sm text-muted-foreground">
              Unable to retrieve the latest operational data.
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
        >
          Retry
        </Button>
      </div>
    );
  }

  // All dashboard information now comes from Supabase.
  const stats = dashboardData.stats;

  const isNationalOverview =
    isNationalAdmin &&
    effectiveState === "all";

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
      description: "Active registered schools",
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

        {/* Live database statistics */}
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
            <RegistrationChart
              data={dashboardData.trends}
            />
          </div>

          <VerificationChart
            stats={stats}
          />
        </div>

        {/* Quick actions */}
        <QuickActions />

        {/* State or school registration table */}
        <RegistrationTable
          key={effectiveState}
          data={dashboardData.registrationSummary}
          mode={isNationalOverview ? "state" : "school"}
          onSelectState={
            isNationalAdmin
              ? setSelectedState
              : undefined
          }
        />

        {/* Biometric statistics and activities */}
        <div className="grid gap-5 lg:grid-cols-2">
          <BiometricOverview
            data={dashboardData.biometrics ?? EMPTY_BIOMETRICS}
          />

          <RecentActivities
            data={dashboardData.recentActivities}
          />
        </div>

        {/* Recent participant registrations */}
        <RecentParticipants
          data={dashboardData.recentParticipants}
          showState={isNationalOverview}
        />

        {/* Database source indicator */}
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <ShieldCheck className="size-3.5 text-green-600" />

          Live operational data from NPCMS database.
        </div>
      </motion.div>
    </MotionConfig>
  );
}
