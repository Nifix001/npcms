
"use client";

import { useState } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  School,
  Users,
  ShieldCheck,
  Clock,
  ArrowUpRight,
  Search,
  LockKeyhole,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";

import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@/components/ui/tabs";

import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "@/components/ui/table";

import { useAdmin } from "@/providers/admin-provider";
import { getStateName } from "@/constants/states";

import {
  useSchools,
} from "@/features/schools/hooks/use-schools";

import {
  useParticipants,
} from "@/features/participants/hooks/use-participants";

import {
  getParticipantName,
} from "@/features/participants/types/participant.types";

import {
  ParticipantStatus,
} from "@/features/participants/components/participant-status";

import {
  StatCard,
} from "@/features/dashboard/components/stat-card";

import {
  VerificationChart,
} from "@/features/dashboard/components/verification-chart";

export function StateDetails({
  code,
}: {
  code: string;
}) {
  const { isNationalAdmin } = useAdmin();

  const schools = useSchools().filter(
    (school) => school.stateId === code
  );

  const participants = useParticipants().filter(
    (participant) => participant.stateId === code
  );

  const [search, setSearch] = useState("");

  const stateName = getStateName(code);

  if (!isNationalAdmin || !stateName) {
    return (
      <div className="space-y-4 rounded-xl border bg-card p-10 text-center">
        <LockKeyhole className="mx-auto size-12 text-muted-foreground" />

        <h2 className="text-xl font-semibold">
          Jurisdiction unavailable
        </h2>

        <Button render={<Link href="/dashboard" />}>
          Return to Dashboard
        </Button>
      </div>
    );
  }

  const verified = participants.filter(
    (p) => p.verificationStatus === "VERIFIED"
  ).length;

  const rejected = participants.filter(
    (p) => p.verificationStatus === "REJECTED"
  ).length;

  const pending = participants.length - verified - rejected;

  const stats = {
    totalParticipants: participants.length,
    totalSchools: schools.length,
    verifiedParticipants: verified,
    pendingParticipants: pending,
    rejectedParticipants: rejected,
  };

  const filteredParticipants = participants.filter((p) =>
    `${getParticipantName(p)} ${p.registrationId} ${p.schoolName}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">

      <Button
        variant="ghost"
        render={<Link href="/states" />}
      >
        <ArrowLeft className="mr-2 size-4" />
        Back to States &amp; FCT
      </Button>

      <div className="rounded-xl bg-linear-to-r from-[#064E3B] to-[#00843D] p-6 text-white sm:p-8">
        <div className="flex items-center gap-5">
          <div className="flex size-20 shrink-0 items-center justify-center rounded-xl bg-white/10 text-3xl font-bold">
            {code}
          </div>

          <div>
            <h1 className="text-3xl font-bold">
              {stateName}
            </h1>

            <p className="mt-2 text-sm text-emerald-100">
              National Principal Cup 2027
            </p>

            <p className="mt-1 text-xs text-emerald-200">
              National oversight workspace
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Registered Schools"
          value={schools.length}
          description="Active school records"
          icon={School}
          variant="blue"
        />

        <StatCard
          title="Participants"
          value={participants.length}
          description="State registrations"
          icon={Users}
          variant="purple"
        />

        <StatCard
          title="Verified"
          value={verified}
          description="Approved participants"
          icon={ShieldCheck}
          variant="green"
        />

        <StatCard
          title="Pending"
          value={pending}
          description="Awaiting review or correction"
          icon={Clock}
          variant="amber"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <VerificationChart stats={stats} />

        <Card className="shadow-none">
          <CardContent className="space-y-5 p-6">
            <h2 className="font-semibold">
              State Administration
            </h2>

            <div className="rounded-lg border bg-muted/30 p-4">
              <p className="text-sm font-medium">
                Administrator assignments
              </p>

              <p className="mt-2 text-sm text-muted-foreground">
                Administrator accounts and assignments
                will be connected in the administration module.
              </p>
            </div>

            <div className="rounded-lg border p-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-primary" />

                <p className="text-sm font-medium">
                  Verification Policy
                </p>
              </div>

              <p className="mt-2 text-sm text-muted-foreground">
                Only administrators assigned to this
                jurisdiction can approve or reject
                participant verification.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="schools">
        <TabsList>
          <TabsTrigger value="schools">
            Schools ({schools.length})
          </TabsTrigger>

          <TabsTrigger value="participants">
            Participants ({participants.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="schools">
          <Card className="mt-4 shadow-none">
            <CardContent className="overflow-x-auto p-5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>School</TableHead>
                    <TableHead>LGA</TableHead>
                    <TableHead>Participants</TableHead>
                    <TableHead>Verified</TableHead>
                    <TableHead />
                  </TableRow>
                </TableHeader>

                <TableBody>
                  {schools.map((school) => {
                    const records = participants.filter(
                      (p) => p.schoolId === school.id
                    );

                    return (
                      <TableRow key={school.id}>
                        <TableCell className="font-medium">
                          {school.name}
                        </TableCell>

                        <TableCell>{school.lga}</TableCell>

                        <TableCell>
                          {records.length}
                        </TableCell>

                        <TableCell>
                          {
                            records.filter(
                              (p) =>
                                p.verificationStatus === "VERIFIED"
                            ).length
                          }
                        </TableCell>

                        <TableCell>
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="View school"
                            render={<Link href={`/schools/${school.id}`} />}
                          >
                            <ArrowUpRight className="size-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {!schools.length && (
                    <TableRow>
                      <TableCell
                        colSpan={5}
                        className="h-32 text-center text-muted-foreground"
                      >
                        No registered schools.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="participants">
          <Card className="mt-4 shadow-none">
            <CardContent className="space-y-4 p-5">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  className="pl-9"
                  value={search}
                  placeholder="Search state participants..."
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                />
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Participant</TableHead>
                      <TableHead>School</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {filteredParticipants.map((p) => (
                      <TableRow key={p.id}>
                        <TableCell>
                          <p className="font-medium">
                            {getParticipantName(p)}
                          </p>

                          <p className="text-xs text-muted-foreground">
                            {p.registrationId}
                          </p>
                        </TableCell>

                        <TableCell>
                          {p.schoolName}
                        </TableCell>

                        <TableCell>
                          <ParticipantStatus
                            status={p.verificationStatus}
                          />
                        </TableCell>

                        <TableCell>
                          <Link
                            href={`/participants/${p.id}`}
                            aria-label="View participant"
                          >
                            <Button variant="ghost" size="icon">
                              <ArrowUpRight className="size-4" />
                            </Button>
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}

                    {!filteredParticipants.length && (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="h-32 text-center text-muted-foreground"
                        >
                          No matching participants.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
