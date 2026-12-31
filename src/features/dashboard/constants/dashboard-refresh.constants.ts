export const DASHBOARD_REFRESH_POLICY = {
  FILTER_OPTIONS: {
    staleTime: 60_000,
    gcTime: 0,
    refetchInterval: false,
  },

  ANALYTICS: {
    staleTime: 60_000,
    gcTime: 0,
    refetchInterval: 120_000,
  },

  REGISTRATION_TRENDS: {
    staleTime: 60_000,
    gcTime: 0,
    refetchInterval: false,
  },

  COMPLIANCE: {
    staleTime: 60_000,
    gcTime: 0,
    refetchInterval: false,
  },

  PARTICIPATION: {
    staleTime: 60_000,
    gcTime: 0,
    refetchInterval: false,
  },

  OPERATIONS: {
    staleTime: 30_000,
    gcTime: 0,
    refetchInterval: 60_000,
  },
} as const;

export const DASHBOARD_SHARED_QUERY_OPTIONS = {
  refetchOnMount: "always",

  refetchOnWindowFocus: true,

  refetchOnReconnect: true,

  refetchIntervalInBackground: false,

  retry: false,
} as const;