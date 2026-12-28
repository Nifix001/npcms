"use client";

import Link from "next/link";

import {
  AlertCircle,
  RotateCcw,
  ArrowLeft,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";


interface Props {

  error: Error & {
    digest?: string;
  };

  reset: () => void;

}


export default function AdministratorsError({
  reset,
}: Props) {

  return (

    <div className="flex min-h-100 items-center justify-center">

      <div className="w-full max-w-md space-y-5 rounded-xl border bg-card p-8 text-center">

        <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-destructive/10">

          <AlertCircle className="size-7 text-destructive" />

        </div>

        <div className="space-y-2">

          <h2 className="text-lg font-semibold">

            Unable to load administrator information

          </h2>

          <p className="text-sm text-muted-foreground">

            The requested administrator information
            could not be loaded. Please try again or
            return to the administrator directory.

          </p>

        </div>


        <div className="flex flex-wrap justify-center gap-3">

          <Button
            onClick={reset}
          >

            <RotateCcw className="mr-2 size-4" />

            Try again

          </Button>


          <Link

            href="/administrators"

            className="inline-flex h-10 items-center justify-center gap-2 rounded-md border px-4 text-sm font-medium hover:bg-muted"

          >

            <ArrowLeft className="size-4" />

            Administrators

          </Link>

        </div>

      </div>

    </div>

  );

}