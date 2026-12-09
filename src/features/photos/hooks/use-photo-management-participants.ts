"use client";

import { useQuery } from "@tanstack/react-query";

import { useAdmin } from "@/providers/admin-provider";

import {
  getPhotoManagementParticipantsAction,
} from "../actions/photo.actions";

import type {
  PhotoManagementFilters,
} from "../types/photo-management.types";

export function usePhotoManagementParticipants(
  filters: PhotoManagementFilters
) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "photo-management-participants",
      admin.id,
      filters,
    ],
    queryFn: () =>
      getPhotoManagementParticipantsAction(filters),
    enabled: filters.stateId !== "",
    placeholderData: (previousData) => previousData,
  });
}

export function usePhotoManagementSummary() {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "photo-management-summary",
      admin.id,
    ],
    queryFn: () =>
      import("../actions/photo.actions").then(
        ({ getPhotoManagementSummaryAction }) =>
          getPhotoManagementSummaryAction()
      ),
  });
}
