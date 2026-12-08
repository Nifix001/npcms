
"use client";

import { ArrowRight } from "lucide-react";

import {
    Card,
    CardHeader,
    CardTitle,
    CardDescription,
    CardContent,
} from "@/components/ui/card";

import {
    Table,
    TableHeader,
    TableHead,
    TableBody,
    TableRow,
    TableCell,
} from "@/components/ui/table";

import {
    Avatar,
    AvatarFallback,
} from "@/components/ui/avatar";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import type {
    RecentParticipant,
    ParticipantStatus,
} from "../types/dashboard.types";
import { useRouter } from "next/navigation";

const statusStyles: Record<
    ParticipantStatus,
    string
> = {
    VERIFIED:
        "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
    PENDING:
        "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    REJECTED:
        "bg-red-500/10 text-red-600 dark:text-red-400",
    CORRECTION_REQUIRED:
        "bg-blue-500/10 text-blue-600 dark:text-blue-400",
};

const statusLabels: Record<
    ParticipantStatus,
    string
> = {
    VERIFIED: "Verified",
    PENDING: "Pending",
    REJECTED: "Rejected",
    CORRECTION_REQUIRED: "Correction Required",
};

interface RecentParticipantsProps {
    data: RecentParticipant[];
    showState?: boolean;
}

export function RecentParticipants({
    data,
    showState = true,
}: RecentParticipantsProps) {
    
    const router = useRouter();

    return (
        <Card className="min-w-0 shadow-none">
            <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
                <div>
                    <CardTitle className="text-base">
                        Recent Participants
                    </CardTitle>

                    <CardDescription className="mt-1">
                        Latest participant registrations
                    </CardDescription>
                </div>

                <Button
                    variant="ghost"
                    size="sm"
                    className="text-primary"
                    onClick={() => {
                        router.push("/participants");
                    }}
                >
                    View all
                    <ArrowRight className="ml-2 size-4" />
                </Button>
            </CardHeader>

            <CardContent>
                <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-muted/40">
                                <TableHead>Participant</TableHead>
                                <TableHead>School</TableHead>

                                {showState && (
                                    <TableHead>State</TableHead>
                                )}

                                <TableHead>Status</TableHead>
                            </TableRow>
                        </TableHeader>

                        <TableBody>
                            {data.map((participant) => {
                                const initials = participant.fullName
                                    .split(" ")
                                    .slice(0, 2)
                                    .map((name) => name[0])
                                    .join("");

                                return (
                                    <TableRow key={participant.id}>
                                        <TableCell>
                                            <div className="flex min-w-47.5 items-center gap-3">
                                                <Avatar className="size-9">
                                                    <AvatarFallback className="bg-accent text-xs font-medium text-accent-foreground">
                                                        {initials}
                                                    </AvatarFallback>
                                                </Avatar>

                                                <div>
                                                    <p className="text-sm font-medium">
                                                        {participant.fullName}
                                                    </p>

                                                    <p className="mt-1 text-[10px] text-muted-foreground">
                                                        {participant.registrationId}
                                                    </p>
                                                </div>
                                            </div>
                                        </TableCell>

                                        <TableCell className="text-xs">
                                            {participant.school}
                                        </TableCell>

                                        {showState && (
                                            <TableCell className="text-xs">
                                                {participant.state}
                                            </TableCell>
                                        )}

                                        <TableCell>
                                            <span
                                                className={cn(
                                                    "inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium",
                                                    statusStyles[participant.status]
                                                )}
                                            >
                                                {statusLabels[participant.status]}
                                            </span>
                                        </TableCell>
                                    </TableRow>
                                );
                            })}

                            {!data.length && (
                                <TableRow>
                                    <TableCell
                                        colSpan={showState ? 4 : 3}
                                        className="h-24 text-center text-muted-foreground"
                                    >
                                        No recent participants.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </div>
            </CardContent>
        </Card>
    );
}
