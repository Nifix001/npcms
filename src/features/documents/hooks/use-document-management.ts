"use client";

import { useQuery } from "@tanstack/react-query";

import { useAdmin } from "@/providers/admin-provider";

import {
  getDocumentManagementParticipantsAction,
  getDocumentManagementSummaryAction,
  getParticipantDocumentHistoryAction,
  getDocumentManagementParticipantAction,
} from "../actions/document-management.actions";

import type {
  DocumentManagementFilters,
} from "../types/document-management.types";

export function useDocumentManagementParticipants(
  filters: DocumentManagementFilters
) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "document-management-participants",
      admin.id,
      filters,
    ],
    queryFn: () =>
      getDocumentManagementParticipantsAction(filters),
    placeholderData: (previousData) => previousData,
  });
}

export function useDocumentManagementSummary() {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "document-management-summary",
      admin.id,
    ],
    queryFn: getDocumentManagementSummaryAction,
  });
}

export function useParticipantDocumentHistory(
  participantId?: string,
  page = 1,
  pageSize = 10
) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "participant-document-history",
      admin.id,
      participantId ?? "all",
      page,
      pageSize,
    ],
    queryFn: () =>
      getParticipantDocumentHistoryAction({
        participantId,
        page,
        pageSize,
      }),
  });
}


/**
 * Loads one participant for direct-link document management.
 */
export function useDocumentManagementParticipant(
  participantId: string
) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: [
      "document-management-participant",
      admin.id,
      participantId,
    ],
    queryFn: () =>
      getDocumentManagementParticipantAction(participantId),
    enabled: Boolean(participantId),
  });
}
