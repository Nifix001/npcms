"use client";

import {
  useQuery,
  useMutation,
  useQueryClient,
  keepPreviousData,
} from "@tanstack/react-query";

import { useAdmin } from "@/providers/admin-provider";

import {
  getSchoolsAction,
  getSchoolAction,
  createSchoolAction,
  updateSchoolAction,
  archiveSchoolAction,
} from "../actions/school.actions";

import type {
  SchoolDatabaseInput,
} from "../schemas/school-database.schema";

export interface SchoolFilters {
  stateId: string;
  schoolType: "all" | "PUBLIC" | "PRIVATE";
  search: string;
  page: number;
  pageSize: number;
}

export function useSchoolsQuery(filters: SchoolFilters) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: ["schools", admin.id, filters],
    queryFn: () => getSchoolsAction(filters),
    placeholderData: keepPreviousData,
  });
}

export function useSchoolQuery(id: string) {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: ["school", admin.id, id],
    queryFn: () => getSchoolAction(id),
    enabled: Boolean(id),
  });
}

export function useSchoolMutations() {
  const queryClient = useQueryClient();

  async function invalidate() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["schools"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["school"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["participants"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["participant"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["dashboard"],
      }),
      queryClient.invalidateQueries({
        queryKey: ["states"],
      }),
    ]);
  }

  const createSchool = useMutation({
    mutationFn: createSchoolAction,
    onSuccess: invalidate,
  });

  const updateSchool = useMutation({
    mutationFn: ({
      id,
      values,
    }: {
      id: string;
      values: SchoolDatabaseInput;
    }) => updateSchoolAction(id, values),

    onSuccess: invalidate,
  });

  const archiveSchool = useMutation({
    mutationFn: archiveSchoolAction,
    onSuccess: invalidate,
  });

  return {
    createSchool,
    updateSchool,
    archiveSchool,
  };
}