"use client";

import { CalendarDays, MapPin } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { NIGERIAN_STATES } from "@/constants/states";
import { useAdmin } from "@/providers/admin-provider";

interface DashboardFiltersProps {
  selectedState: string;
  onStateChange: (value: string) => void;
}

export function DashboardFilters({
  selectedState,
  onStateChange,
}: DashboardFiltersProps) {
  const { admin, isNationalAdmin } = useAdmin();

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Select value="2027">
        <SelectTrigger
          aria-label="Championship edition"
          className="w-43.75 bg-card"
        >
          <CalendarDays className="size-4 text-muted-foreground" />
          <SelectValue />
        </SelectTrigger>

        <SelectContent>
          <SelectItem value="2027">
            2027 Championship
          </SelectItem>
        </SelectContent>
      </Select>

      {isNationalAdmin ? (
        <Select
          value={selectedState}
          onValueChange={(value) => {
            if (value !== null) {
              onStateChange(value);
            }
          }}
        >
          <SelectTrigger
            aria-label="Filter by state"
            className="w-52.5 bg-card"
          >
            <MapPin className="size-4 text-muted-foreground" />
            <SelectValue placeholder="Select state" />
          </SelectTrigger>

          <SelectContent>
            <SelectItem value="all">
              All States & FCT
            </SelectItem>

            {NIGERIAN_STATES.map((state) => (
              <SelectItem
                key={state.code}
                value={state.code}
              >
                {state.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <div className="flex h-9 items-center gap-2 rounded-md border bg-card px-3 text-sm">
          <MapPin className="size-4 text-primary" />
          {admin.stateName}
        </div>
      )}
    </div>
  );
}
