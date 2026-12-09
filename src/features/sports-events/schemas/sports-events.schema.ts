
import { z } from "zod";

export const registrationFieldSchema = z
  .object({
    key: z
      .string()
      .regex(
        /^[a-z][a-z0-9_]{0,39}$/,
        "Use a lowercase key beginning with a letter."
      ),
    label: z.string().trim().min(1).max(80),
    type: z.enum([
      "text",
      "number",
      "select",
      "date",
      "boolean",
    ]),
    required: z.boolean().optional(),
    options: z.array(z.string().trim().min(1)).min(1).max(50).optional(),
  })
  .strict()
  .superRefine((field, context) => {
    if (field.type === "select" && !field.options?.length) {
      context.addIssue({
        code: "custom",
        path: ["options"],
        message: "Select fields require at least one option.",
      });
    }

    if (field.type !== "select" && field.options !== undefined) {
      context.addIssue({
        code: "custom",
        path: ["options"],
        message: "Options are only supported for select fields.",
      });
    }
  });

export const registrationFieldsSchema = z
  .array(registrationFieldSchema)
  .max(30)
  .superRefine((fields, context) => {
    const keys = new Set<string>();

    fields.forEach((field, index) => {
      if (keys.has(field.key)) {
        context.addIssue({
          code: "custom",
          path: [index, "key"],
          message: "Registration field keys must be unique.",
        });
      }

      keys.add(field.key);
    });
  });

export const sportFormatSchema = z.enum([
  "INDIVIDUAL",
  "TEAM",
  "BOTH",
]);

export const genderCategorySchema = z.enum([
  "MALE",
  "FEMALE",
  "MIXED",
]);

export const createSportSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_]{2,40}$/),
  name: z.string().trim().min(2).max(100),
  description: z.string().trim().max(500).default(""),
  sportFormat: sportFormatSchema,
  registrationFields: registrationFieldsSchema.default([]),
});

export const updateSportSchema = createSportSchema.extend({
  sportId: z.string().uuid(),
  isActive: z.boolean(),
});

export const createEventSchema = z.object({
  editionId: z.string().uuid(),
  sportId: z.string().uuid(),
  eventCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_]{2,40}$/),
  name: z.string().trim().min(2).max(150),
  discipline: z.string().trim().max(100).default(""),
  ageCategory: z.string().trim().max(80).default(""),
  genderCategory: genderCategorySchema,
  registrationFields: registrationFieldsSchema.default([]),
});

export const updateEventSchema = z.object({
  eventId: z.string().uuid(),
  eventCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_]{2,40}$/),
  name: z.string().trim().min(2).max(150),
  discipline: z.string().trim().max(100).default(""),
  ageCategory: z.string().trim().max(80).default(""),
  genderCategory: genderCategorySchema,
  registrationFields: registrationFieldsSchema.default([]),
  isActive: z.boolean(),
});

export type RegistrationField = z.infer<
  typeof registrationFieldSchema
>;

export type SportInput = z.infer<
  typeof createSportSchema
>;

export type SportUpdateInput = z.infer<
  typeof updateSportSchema
>;

export type EventInput = z.infer<
  typeof createEventSchema
>;

export type EventUpdateInput = z.infer<
  typeof updateEventSchema
>;
