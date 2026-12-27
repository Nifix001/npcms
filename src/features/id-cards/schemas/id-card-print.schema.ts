import { z } from "zod";

import {
  ID_CARD_PRINT_FORMATS,
} from "../constants/id-card-print.constants";

export const idCardPrintFormatSchema =
  z.enum(ID_CARD_PRINT_FORMATS);

export const idCardPrintRequestSchema = z
  .object({
    cardId: z.uuid(),

    format: idCardPrintFormatSchema,
  })
  .strict();

export type IdCardPrintInput = z.infer<
  typeof idCardPrintRequestSchema
>;