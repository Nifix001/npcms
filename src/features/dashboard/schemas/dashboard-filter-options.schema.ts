import { z } from "zod";

import {
  dashboardAnalyticsEditionSchema,
} from "./dashboard-analytics.schema";

export const dashboardEditionOptionSchema =
  dashboardAnalyticsEditionSchema
    .extend({
      isCurrent: z.boolean(),
    })
    .strict();

export const dashboardStateOptionSchema = z
  .object({
    id: z.uuid(),
    name: z.string().min(1),
    isActive: z.boolean(),
  })
  .strict();

export const dashboardFilterOptionsSchema = z
  .object({
    canSelectState: z.boolean(),

    assignedStateId: z.uuid().nullable(),

    currentEditionId: z.uuid().nullable(),

    editions: z.array(
      dashboardEditionOptionSchema
    ),

    states: z.array(
      dashboardStateOptionSchema
    ),
  })
  .strict()
  .superRefine((data, context) => {
    const currentEditions =
      data.editions.filter(
        (edition) => edition.isCurrent
      );

    if (currentEditions.length > 1) {
      context.addIssue({
        code: "custom",
        message:
          "Multiple current championship editions.",
        path: ["editions"],
      });
    }

    if (
      (currentEditions[0]?.id ?? null) !==
      data.currentEditionId
    ) {
      context.addIssue({
        code: "custom",
        message:
          "Current championship edition mismatch.",
        path: ["currentEditionId"],
      });
    }

    const editionIds =
      data.editions.map(
        (edition) => edition.id
      );

    if (
      new Set(editionIds).size !==
      editionIds.length
    ) {
      context.addIssue({
        code: "custom",
        message:
          "Duplicate championship edition options.",
        path: ["editions"],
      });
    }

    const stateIds =
      data.states.map(
        (state) => state.id
      );

    if (
      new Set(stateIds).size !==
      stateIds.length
    ) {
      context.addIssue({
        code: "custom",
        message:
          "Duplicate state options.",
        path: ["states"],
      });
    }

    if (data.canSelectState) {
      if (data.assignedStateId !== null) {
        context.addIssue({
          code: "custom",
          message:
            "Invalid national dashboard scope.",
          path: ["assignedStateId"],
        });
      }
    } else {
      if (
        !data.assignedStateId ||
        data.states.length !== 1 ||
        data.states[0]?.id !==
          data.assignedStateId
      ) {
        context.addIssue({
          code: "custom",
          message:
            "Invalid assigned-state dashboard scope.",
          path: ["states"],
        });
      }
    }
  });