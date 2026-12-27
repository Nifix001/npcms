"use client";

import { useState } from "react";

import {
  CreditCard,
  RotateCw,
} from "lucide-react";

import {
  Button,
} from "@/components/ui/button";

import {
  IdCardFront,
} from "./id-card-front";

import {
  IdCardBack,
} from "./id-card-back";

import {
  formatIdCardSports,
} from "../utils/id-card-formatters";

import type {
  IdCardRenderData,
  IdCardSide,
} from "../types/id-card-render.types";

interface IdCardPreviewComponentProps {
  data: IdCardRenderData;
}

export function IdCardPreview({
  data,
}: IdCardPreviewComponentProps) {
  const [side, setSide] =
    useState<IdCardSide>("FRONT");

  return (
    <div className="space-y-4">
      {/* Preview toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <CreditCard className="h-5 w-5 text-muted-foreground" />

          <div>
            <p className="text-sm font-semibold">
              Official participant ID
            </p>

            <p className="text-xs text-muted-foreground">
              CR80 · 85.6 × 53.98 mm
            </p>
          </div>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() =>
            setSide((current) =>
              current === "FRONT"
                ? "BACK"
                : "FRONT"
            )
          }
        >
          <RotateCw className="mr-2 h-4 w-4" />

          Flip Card
        </Button>
      </div>

      {/* Front/back selection */}
      <div className="flex gap-2 rounded-lg bg-muted p-1">
        <Button
          variant={
            side === "FRONT"
              ? "default"
              : "ghost"
          }
          size="sm"
          className="flex-1"
          aria-pressed={side === "FRONT"}
          onClick={() => setSide("FRONT")}
        >
          Front
        </Button>

        <Button
          variant={
            side === "BACK"
              ? "default"
              : "ghost"
          }
          size="sm"
          className="flex-1"
          aria-pressed={side === "BACK"}
          onClick={() => setSide("BACK")}
        >
          Back
        </Button>
      </div>

      {/* Card rendering */}
      <div className="rounded-xl border bg-muted/40 p-3 sm:p-6">
        <div
          className="mx-auto w-full max-w-160 overflow-hidden rounded-xl border bg-white shadow-lg"
          style={{
            aspectRatio: "85.6 / 53.98",
          }}
        >
          {side === "FRONT" ? (
            <IdCardFront data={data} />
          ) : (
            <IdCardBack data={data} />
          )}
        </div>
      </div>

      {/* Full card information */}
      <div className="grid gap-3 rounded-lg border p-4 sm:grid-cols-2">
        <div>
          <p className="text-xs text-muted-foreground">
            Participant
          </p>

          <p className="wrap-break-word text-sm font-medium">
            {data.participantName}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">
            Card number
          </p>

          <p className="break-all font-mono text-sm">
            {data.cardNumber}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">
            School
          </p>

          <p className="wrap-break-word text-sm font-medium">
            {data.schoolName}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">
            Registered sports
          </p>

          <p className="wrap-break-word text-sm font-medium">
            {formatIdCardSports(data.sports)}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">
            Card version
          </p>

          <p className="text-sm font-medium">
            Version {data.version}
          </p>
        </div>

        <div>
          <p className="text-xs text-muted-foreground">
            Status at preview generation
          </p>

          <p className="text-sm font-medium text-green-600">
            Active
          </p>
        </div>
      </div>

      <p className="text-center text-xs text-muted-foreground">
        Preview only. Official printing and PDF
        generation will be available through the
        ID card printing workflow.
      </p>
    </div>
  );
}