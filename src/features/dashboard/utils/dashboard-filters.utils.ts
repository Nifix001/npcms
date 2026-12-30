import type {
  DashboardAnalyticsFilters,
} from "../types/dashboard-analytics.types";

import type {
  DashboardFilterOptions,
} from "../types/dashboard-filter-options.types";

export function getInitialDashboardFilters(
  options: DashboardFilterOptions
): DashboardAnalyticsFilters {
  return {
    editionId: null,

    stateId: options.canSelectState
      ? null
      : options.assignedStateId,
  };
}

export function normalizeDashboardFilters(
  filters: DashboardAnalyticsFilters,
  options: DashboardFilterOptions
): DashboardAnalyticsFilters {
  const editionExists =
    filters.editionId !== null &&
    options.editions.some(
      (edition) =>
        edition.id === filters.editionId
    );

  const stateExists =
    filters.stateId !== null &&
    options.states.some(
      (state) =>
        state.id === filters.stateId
    );

  return {
    editionId: editionExists
      ? filters.editionId
      : null,

    stateId: options.canSelectState
      ? stateExists
        ? filters.stateId
        : null
      : options.assignedStateId,
  };
}

export function areDashboardFiltersEqual(
  first: DashboardAnalyticsFilters,
  second: DashboardAnalyticsFilters
): boolean {
  return (
    first.editionId === second.editionId &&
    first.stateId === second.stateId
  );
}

export function getSelectedDashboardEdition(
  filters: DashboardAnalyticsFilters,
  options: DashboardFilterOptions
) {
  const editionId =
    filters.editionId ??
    options.currentEditionId;

  return (
    options.editions.find(
      (edition) => edition.id === editionId
    ) ?? null
  );
}

export function getSelectedDashboardState(
  filters: DashboardAnalyticsFilters,
  options: DashboardFilterOptions
) {
  const stateId = options.canSelectState
    ? filters.stateId
    : options.assignedStateId;

  return (
    options.states.find(
      (state) => state.id === stateId
    ) ?? null
  );
}