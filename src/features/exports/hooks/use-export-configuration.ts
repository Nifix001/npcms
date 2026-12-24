"use client";

import {
  useQuery,
  useMutation,
} from "@tanstack/react-query";

import {
  getExportConfigurationOptionsAction,
  getExportDependentOptionsAction,
  validateExportConfigurationAction,
} from "../actions/export-configuration.actions";

import type {
  ExportConfiguration,
} from "../types/export-configuration.types";


export function useExportConfigurationOptions(
  scopeKey: string
) {
  return useQuery({
    queryKey: [
      "export-configuration-options",
      scopeKey,
    ],

    queryFn: async () => {
      const result =
        await getExportConfigurationOptionsAction();

      if (!result.success) {
        throw new Error(
          result.error
        );
      }

      return result.data;
    },

    staleTime: 0,
  });
}


interface DependentOptionsInput {
  editionId: string;

  stateId: string | null;

  sportId: string | null;
}


export function useExportDependentOptions(
  scopeKey: string,
  input: DependentOptionsInput
) {
  return useQuery({
    queryKey: [
      "export-dependent-options",
      scopeKey,
      input.editionId,
      input.stateId,
      input.sportId,
    ],

    enabled:
      Boolean(input.editionId),

    queryFn: async () => {
      const result =
        await getExportDependentOptionsAction(
          input
        );

      if (!result.success) {
        throw new Error(
          result.error
        );
      }

      return result.data;
    },

    staleTime: 0,
  });
}


export function useValidateExportConfiguration() {
  return useMutation({
    mutationFn: async (
      configuration: ExportConfiguration
    ) => {
      const result =
        await validateExportConfigurationAction(
          configuration
        );

      if (!result.success) {
        throw new Error(
          result.error
        );
      }

      return result.data;
    },
  });
}