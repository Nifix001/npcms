
"use client";

import { useState } from "react";
import Link from "next/link";

import {
  ArrowLeft,
  School as SchoolIcon,
  Users,
  ShieldCheck,
  Clock,
  Pencil,
  UserPlus,
  ArrowUpRight,
  Search,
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

import {
  StatCard,
} from "@/features/dashboard/components/stat-card";

import {
  ParticipantStatus,
} from "@/features/participants/components/participant-status";

import {
  getParticipantName,
} from "@/features/participants/types/participant.types";

import { getStateName } from "@/constants/states";

import {
  useSchool,
  useSchoolParticipants,
} from "../hooks/use-schools";

export function SchoolDetails({
  id,
}: {
  id: string;
}) {
  const school = useSchool(id);
  const participants = useSchoolParticipants(id);

  const [search, setSearch] = useState("");

  if (!school) {
    return (
      <div className="space-y-4 rounded-xl border bg-card p-10 text-center">
        <SchoolIcon className="mx-auto size-12 text-muted-foreground" />

        <h2 className="text-xl font-semibold">
          School unavailable
        </h2>

        <Link
          href="/schools"
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-xs hover:bg-primary/90"
        >
          Back to Schools
        </Link>
      </div>
    );
  }

  const verified = participants.filter(
    (p) => p.verificationStatus === "VERIFIED"
  ).length;

  const pending = participants.filter(
    (p) =>
      p.verificationStatus === "PENDING" ||
      p.verificationStatus === "CORRECTION_REQUIRED"
  ).length;

  const filtered = participants.filter((p) =>
    `${getParticipantName(p)} ${p.registrationId}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  const information = [
    ["School Name", school.name],
    ["School Code", school.schoolCode],
    ["State", getStateName(school.stateId)],
    ["Local Government Area", school.lga],
    ["School Type", school.schoolType],
    ["Address", school.address],
    ["Principal", school.principalName],
    ["Contact Person", school.contactPerson],
    ["Phone Number", school.phone],
    ["Email Address", school.email],
  ];

  return (
    <div className="space-y-6">

      <Link
        href="/schools"
        className="inline-flex h-9 items-center justify-center rounded-md px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground"
      >
        <ArrowLeft className="mr-2 size-4" />
        Back to Schools
      </Link>

      <div className="rounded-xl bg-linear-to-r from-[#064E3B] to-[#00843D] p-6 text-white sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex size-24 items-center justify-center rounded-xl bg-white/10">
            <SchoolIcon className="size-12" />
          </div>

          <div>
            <p className="text-xs text-emerald-200">
              {school.schoolCode}
            </p>

            <h1 className="mt-2 text-3xl font-bold">
              {school.name}
            </h1>

            <p className="mt-2 text-sm text-emerald-100">
              {getStateName(school.stateId)} · {school.lga}
            </p>
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          title="Participants"
          value={participants.length}
          description="Registered school athletes"
          icon={Users}
          variant="blue"
        />

        <StatCard
          title="Verified"
          value={verified}
          description="Approved registrations"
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

      <div className="flex flex-wrap gap-3">
        <Button
          render={
            <Link
              href={`/participants/new?schoolId=${encodeURIComponent(id)}`}
            />
          }
        >
          <UserPlus className="mr-2 size-4" />
          Register Participant
        </Button>

        <Button
          variant="outline"
          render={<Link href={`/schools/${id}/edit`} />}
        >
          <Pencil className="mr-2 size-4" />
          Edit School
        </Button>
      </div>

      <Tabs defaultValue="participants">
        <TabsList>
          <TabsTrigger value="participants">
            Participants
          </TabsTrigger>

          <TabsTrigger value="information">
            School Information
          </TabsTrigger>
        </TabsList>

        <TabsContent value="participants">
          <Card className="mt-4 shadow-none">
            <CardContent className="space-y-5 p-5">

              <div className="relative">
                <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                <Input
                  className="pl-9"
                  placeholder="Search school participants..."
                  value={search}
                  onChange={(event) =>
                    setSearch(event.target.value)
                  }
                />
              </div>

              <div className="overflow-x-auto rounded-lg border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Participant</TableHead>
                      <TableHead>Registration ID</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead />
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {filtered.map((participant) => (
                      <TableRow key={participant.id}>
                        <TableCell className="font-medium">
                          {getParticipantName(participant)}
                        </TableCell>

                        <TableCell className="text-xs">
                          {participant.registrationId}
                        </TableCell>

                        <TableCell>
                          <ParticipantStatus
                            status={participant.verificationStatus}
                          />
                        </TableCell>

                        <TableCell>
                          <Link
                            href={`/participants/${participant.id}`}
                            aria-label="View participant"
                            className="inline-flex size-9 items-center justify-center rounded-md text-sm transition-colors hover:bg-accent hover:text-accent-foreground"
                          >
                            <ArrowUpRight className="size-4" />
                          </Link>
                        </TableCell>
                      </TableRow>
                    ))}

                    {!filtered.length && (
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

        <TabsContent value="information">
          <Card className="mt-4 shadow-none">
            <CardContent className="grid gap-6 p-6 sm:grid-cols-2 lg:grid-cols-3">
              {information.map(([label, value]) => (
                <div key={label}>
                  <p className="text-xs text-muted-foreground">
                    {label}
                  </p>

                  <p className="mt-2 wrap-break-word text-sm font-medium">
                    {value || "Not provided"}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
