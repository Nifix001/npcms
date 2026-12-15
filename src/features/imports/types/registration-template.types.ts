import type { Database } from "@/types/database.types";

import type {
  BulkEditionOption,
  BulkStateOption,
} from "@/features/bulk-management/types/bulk-job-options.types";

type PublicSchema = Database["public"];

export type TemplateGender =
  PublicSchema["Enums"]["participant_gender"];

export type TemplateShirtSize =
  PublicSchema["Enums"]["shirt_size"];

export interface RegistrationTemplateInput {
  stateId: string;
  editionId: string;
}

export interface TemplateSchool {
  id: string;
  stateId: string;
  code: string;
  name: string;
  lga: string;
}

export interface TemplateSport {
  id: string;
  code: string;
  name: string;
  format: string;

  registrationFields:
    PublicSchema["Tables"]["sports"]["Row"]["registration_fields"];
}

export interface TemplateEvent {
  id: string;
  editionId: string;
  sportId: string;
  code: string;
  name: string;
  discipline: string | null;
  ageCategory: string | null;
  genderCategory: string;

  registrationFields:
    PublicSchema["Tables"]["championship_events"]["Row"]["registration_fields"];
}

export interface TemplateReferenceData {
  templateVersion: string;
  generatedAt: string;

  state: BulkStateOption;
  edition: BulkEditionOption;

  schools: TemplateSchool[];
  sports: TemplateSport[];
  events: TemplateEvent[];

  referenceValues: {
    genders: TemplateGender[];
    shirtSizes: TemplateShirtSize[];
  };

  limits: {
    maxParticipants: number;
    maxFileSize: number;
  };
}
