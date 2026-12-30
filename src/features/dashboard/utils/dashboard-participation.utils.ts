import type {
  ParticipationRankingPoint,
  ParticipationSort,
} from "../types/dashboard-participation.types";

export function getParticipationRate(
  numerator: number,
  denominator: number
): number | null {
  if (denominator <= 0) {
    return null;
  }

  return Math.round(
    (numerator / denominator) * 1000
  ) / 10;
}

export function formatParticipationRate(
  numerator: number,
  denominator: number
): string {
  const rate = getParticipationRate(
    numerator,
    denominator
  );

  if (rate === null) {
    return "N/A";
  }

  return `${rate.toLocaleString("en-NG", {
    maximumFractionDigits: 1,
  })}%`;
}

export function formatParticipationCount(
  value: number
): string {
  return value.toLocaleString("en-NG");
}

export function sortParticipation<
  T extends ParticipationRankingPoint
>(
  records: readonly T[],

  sort: ParticipationSort = "PARTICIPANTS"
): T[] {
  return [...records].sort((first, second) => {
    let difference = 0;

    switch (sort) {
      case "VERIFIED":
        difference =
          second.verified - first.verified;
        break;

      case "VERIFICATION_RATE": {
        const firstRate =
          first.participants > 0
            ? first.verified / first.participants
            : -1;

        const secondRate =
          second.participants > 0
            ? second.verified / second.participants
            : -1;

        difference = secondRate - firstRate;
        break;
      }

      case "NAME":
        difference = first.name.localeCompare(
          second.name,
          "en-NG"
        );
        break;

      default:
        difference =
          second.participants - first.participants;
    }

    return (
      difference ||

      first.name.localeCompare(
        second.name,
        "en-NG"
      ) ||

      first.id.localeCompare(second.id)
    );
  });
}

export function getTopParticipation<
  T extends ParticipationRankingPoint
>(
  records: readonly T[],

  limit = 10
): T[] {
  return sortParticipation(records)
    .filter(
      (record) => record.participants > 0
    )
    .slice(0, Math.max(0, limit));
}

export function filterParticipationByName<
  T extends ParticipationRankingPoint
>(
  records: readonly T[],

  search: string
): T[] {
  const normalizedSearch =
    search.trim().toLowerCase();

  if (!normalizedSearch) {
    return [...records];
  }

  return records.filter(
    (record) =>
      record.name.toLowerCase().includes(
        normalizedSearch
      )
  );
}