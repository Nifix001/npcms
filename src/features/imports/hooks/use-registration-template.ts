
"use client";

import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  getTemplateReferenceDataAction,
} from "../actions/registration-template.actions";

import type {
  RegistrationTemplateInput,
} from "../types/registration-template.types";

export type TemplateDownloadStage =
  | "FETCHING"
  | "GENERATING"
  | "COMPLETED";

interface TemplateDownloadOptions {
  onStageChange?: (
    stage: TemplateDownloadStage
  ) => void;
}

export function useRegistrationTemplate(
  options: TemplateDownloadOptions = {}
) {
  return useMutation({
    mutationKey: [
      "registration-template-download",
    ],

    mutationFn: async (
      input: RegistrationTemplateInput
    ) => {
      options.onStageChange?.("FETCHING");

      const result =
        await getTemplateReferenceDataAction(
          input
        );

      if (!result.success) {
        throw new Error(result.error);
      }

      options.onStageChange?.("GENERATING");

      const {
        downloadRegistrationTemplate,
      } = await import(
        "../services/dynamic-excel-template"
      );

      await downloadRegistrationTemplate(
        result.data
      );

      options.onStageChange?.("COMPLETED");

      return {
        stateName: result.data.state.label,
        editionName: result.data.edition.label,

        schoolCount:
          result.data.schools.length,

        sportCount:
          result.data.sports.length,

        eventCount:
          result.data.events.length,
      };
    },

    onSuccess: (result) => {
      toast.success(
        "Registration template generated",
        {
          description:
            `Download initiated for ${result.stateName}.`,
        }
      );
    },

    onError: (error) => {
      toast.error(
        "Unable to download template",
        {
          description:
            error instanceof Error
              ? error.message
              : "Please try again.",
        }
      );
    },

    retry: false,
  });
}
