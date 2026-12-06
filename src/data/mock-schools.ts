import { NIGERIAN_STATES } from "@/constants/states";

import type {
  School,
} from "@/features/schools/types/school.types";

export const MOCK_SCHOOL_NAMES = [
  "Government College",
  "Community High School",
  "Unity Secondary School",
  "Model Secondary School",
];

export const mockSchools: School[] =
  NIGERIAN_STATES.flatMap((state) =>
    MOCK_SCHOOL_NAMES.map((name, index) => ({
      id: `${state.code}-school-${index + 1}`,

      schoolCode:
        `SCH-${state.code}-${String(index + 1).padStart(4, "0")}`,

      name,
      stateId: state.code,

      lga: "Demo LGA",
      address: `Demo school, ${state.name}`,

      schoolType: index === 3 ? "PRIVATE" : "PUBLIC",

      principalName: "",
      contactPerson: "",
      phone: "",
      email: "",

      createdAt: "2026-12-01T10:00:00Z",
      updatedAt: "2026-12-01T10:00:00Z",
      createdBy: "Demo Administrator",

      deletedAt: null,
    }))
  );
