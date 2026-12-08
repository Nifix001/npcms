"use client";

import { useQuery } from "@tanstack/react-query";

import { useAdmin } from "@/providers/admin-provider";

import {
  getStatesAction,
} from "../actions/state.actions";

export function useStates() {
  const { admin } = useAdmin();

  return useQuery({
    queryKey: ["states", admin.id],
    queryFn: getStatesAction,
    staleTime: Infinity,
  });
}