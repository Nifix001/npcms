"use client";

import {
  Users,
  School,
  FileSpreadsheet,
  History,
} from "lucide-react";

import { StatCard } from
  "@/features/dashboard/components/stat-card";

interface ExportStatisticsProps {
  totalParticipants: number;
  totalSchools: number;
  totalExports: number;
}

export function ExportStatistics({
  totalParticipants,
  totalSchools,
  totalExports,
}: ExportStatisticsProps) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        title="Available Participants"
        value={totalParticipants}
        description="Participants within your jurisdiction"
        icon={Users}
        variant="green"
        index={0}
      />

      <StatCard
        title="Available Schools"
        value={totalSchools}
        description="Registered schools"
        icon={School}
        variant="blue"
        index={1}
      />

      <StatCard
        title="Supported Formats"
        value={2}
        description="Excel and CSV"
        icon={FileSpreadsheet}
        variant="purple"
        index={2}
      />

      <StatCard
        title="Total Exports"
        value={totalExports}
        description="Recorded export operations"
        icon={History}
        variant="amber"
        index={3}
      />
    </div>
  );
}