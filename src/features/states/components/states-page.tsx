
"use client";

import { useState } from "react";
import Link from "next/link";

import {
  MapPin,
  School,
  Users,
  ShieldCheck,
  Search,
  LayoutGrid,
  List,
  ArrowUpRight,
  LockKeyhole,
} from "lucide-react";

import { motion } from "motion/react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";

import { useAdmin } from "@/providers/admin-provider";
import { NIGERIAN_STATES } from "@/constants/states";

import {
  useSchools,
} from "@/features/schools/hooks/use-schools";

import {
  useParticipants,
} from "@/features/participants/hooks/use-participants";

import {
  StatCard,
} from "@/features/dashboard/components/stat-card";

export function StatesPage() {
  const { isNationalAdmin } = useAdmin();

  const schools = useSchools();
  const participants = useParticipants();

  const [search, setSearch] = useState("");
  const [view, setView] = useState<"grid" | "list">("grid");

  if (!isNationalAdmin) {
    return (
      <div className="space-y-4 rounded-xl border bg-card p-10 text-center">
        <LockKeyhole className="mx-auto size-12 text-muted-foreground" />

        <h2 className="text-xl font-semibold">
          Access Restricted
        </h2>

        <p className="text-sm text-muted-foreground">
          This page is available to national administrators only.
        </p>

        <Link
          href="/dashboard"
          className="inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Return to Dashboard
        </Link>
      </div>
    );
  }

  const states = NIGERIAN_STATES.map((state) => {
    const stateSchools = schools.filter(
      (school) => school.stateId === state.code
    );

    const records = participants.filter(
      (participant) => participant.stateId === state.code
    );

    const verified = records.filter(
      (participant) =>
        participant.verificationStatus === "VERIFIED"
    ).length;

    return {
      ...state,
      schools: stateSchools.length,
      participants: records.length,
      verified,

      rate: records.length
        ? Math.round((verified / records.length) * 100)
        : 0,
    };
  }).filter((state) =>
    state.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">

      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          States & FCT
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Monitor championship registration across
          all 37 jurisdictions.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Jurisdictions"
          value={NIGERIAN_STATES.length}
          description="36 states and FCT"
          icon={MapPin}
          variant="green"
        />

        <StatCard
          title="Registered Schools"
          value={schools.length}
          description="Schools across all jurisdictions"
          icon={School}
          variant="blue"
        />

        <StatCard
          title="Participants"
          value={participants.length}
          description="Nationwide registrations"
          icon={Users}
          variant="purple"
        />

        <StatCard
          title="Verified Participants"
          value={
            participants.filter(
              (p) => p.verificationStatus === "VERIFIED"
            ).length
          }
          description="State-approved participants"
          icon={ShieldCheck}
          variant="green"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-50 flex-1">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

          <Input
            className="pl-9"
            value={search}
            placeholder="Search states or FCT..."
            onChange={(event) =>
              setSearch(event.target.value)
            }
          />
        </div>

        <div className="flex rounded-lg border bg-card p-1">
          <Button
            variant={view === "grid" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setView("grid")}
          >
            <LayoutGrid className="mr-2 size-4" />
            Grid
          </Button>

          <Button
            variant={view === "list" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setView("list")}
          >
            <List className="mr-2 size-4" />
            List
          </Button>
        </div>
      </div>

      {view === "grid" ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {states.map((state, index) => (
            <motion.div
              key={state.code}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: 0.2,
                delay: Math.min(index * 0.02, 0.3),
              }}
            >
              <Link href={`/states/${state.code}`}>
                <Card className="h-full shadow-none transition-all hover:-translate-y-1 hover:border-primary/50 hover:shadow-md">
                  <CardContent className="space-y-5 p-5">

                    <div className="flex items-center justify-between">
                      <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 font-bold text-primary">
                        {state.code}
                      </div>

                      <ArrowUpRight className="size-4 text-muted-foreground" />
                    </div>

                    <h2 className="text-lg font-semibold">
                      {state.name}
                    </h2>

                    <div className="space-y-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Schools
                        </span>
                        <span className="font-medium">
                          {state.schools}
                        </span>
                      </div>

                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Participants
                        </span>
                        <span className="font-medium">
                          {state.participants}
                        </span>
                      </div>

                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">
                          Verified
                        </span>
                        <span className="font-medium text-primary">
                          {state.verified}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 border-t pt-4">
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">
                          Verification Progress
                        </span>

                        <span className="font-medium">
                          {state.rate}%
                        </span>
                      </div>

                      <Progress value={state.rate} />
                    </div>
                  </CardContent>
                </Card>
              </Link>
            </motion.div>
          ))}
        </div>
      ) : (
        <Card className="shadow-none">
          <CardContent className="overflow-x-auto p-5">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Jurisdiction</TableHead>
                  <TableHead>Schools</TableHead>
                  <TableHead>Participants</TableHead>
                  <TableHead>Verified</TableHead>
                  <TableHead>Progress</TableHead>
                  <TableHead />
                </TableRow>
              </TableHeader>

              <TableBody>
                {states.map((state) => (
                  <TableRow key={state.code}>
                    <TableCell className="font-medium">
                      {state.name}
                    </TableCell>

                    <TableCell>{state.schools}</TableCell>
                    <TableCell>{state.participants}</TableCell>
                    <TableCell>{state.verified}</TableCell>

                    <TableCell>
                      <div className="flex min-w-30 items-center gap-2">
                        <Progress value={state.rate} />

                        <span className="text-xs">
                          {state.rate}%
                        </span>
                      </div>
                    </TableCell>

                    <TableCell>
                      <Link
                        href={`/states/${state.code}`}
                        aria-label={`View ${state.name}`}
                        className="inline-flex size-9 items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
                      >
                        <ArrowUpRight className="size-4" />
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {!states.length && (
        <div className="rounded-xl border bg-card p-10 text-center">
          <MapPin className="mx-auto mb-3 size-10 text-muted-foreground" />

          <p className="font-medium">
            No jurisdictions found.
          </p>
        </div>
      )}

      <p className="text-sm text-muted-foreground">
        Showing {states.length} of 37 jurisdictions.
      </p>
    </div>
  );
}
