
export interface RegistrationTemplateColumn {
  key: string;
  header: string;
  width: number;
  required: boolean;
  format?: string;
}

export const TEMPLATE_SHEETS = {
  INSTRUCTIONS: "Instructions",
  PARTICIPANTS: "Participants",
  SPORT_ENTRIES: "Sport Entries",
  SCHOOLS: "Schools",
  SPORTS_EVENTS: "Sports & Events",
  SPORT_REQUIREMENTS: "Sport Requirements",
  REFERENCE_DATA: "Reference Data",
} as const;

export const PARTICIPANT_TEMPLATE_COLUMNS:
  RegistrationTemplateColumn[] = [
  {
    key: "participantRef",
    header: "Participant Reference",
    width: 25,
    required: true,
    format: "@",
  },
  {
    key: "surname",
    header: "Surname",
    width: 24,
    required: true,
    format: "@",
  },
  {
    key: "firstName",
    header: "First Name",
    width: 24,
    required: true,
    format: "@",
  },
  {
    key: "otherNames",
    header: "Other Names",
    width: 24,
    required: false,
    format: "@",
  },
  {
    key: "nickname",
    header: "Nickname",
    width: 20,
    required: false,
    format: "@",
  },
  {
    key: "dateOfBirth",
    header: "Date of Birth",
    width: 20,
    required: true,
    format: "@",
  },
  {
    key: "gender",
    header: "Gender",
    width: 16,
    required: true,
  },
  {
    key: "nationality",
    header: "Nationality",
    width: 20,
    required: true,
    format: "@",
  },
  {
    key: "placeOfBirth",
    header: "Place of Birth",
    width: 28,
    required: true,
    format: "@",
  },
  {
    key: "nin",
    header: "NIN",
    width: 20,
    required: false,
    format: "@",
  },
  {
    key: "email",
    header: "Email",
    width: 32,
    required: false,
    format: "@",
  },
  {
    key: "phone",
    header: "Phone",
    width: 22,
    required: false,
    format: "@",
  },
  {
    key: "schoolCode",
    header: "School Code",
    width: 26,
    required: true,
    format: "@",
  },
  {
    key: "admissionNumber",
    header: "Admission Number",
    width: 24,
    required: true,
    format: "@",
  },
  {
    key: "yearAdmitted",
    header: "Year Admitted",
    width: 20,
    required: true,
    format: "0",
  },
  {
    key: "hobbies",
    header: "Hobbies",
    width: 30,
    required: false,
    format: "@",
  },
  {
    key: "height",
    header: "Height (cm)",
    width: 18,
    required: true,
    format: "0.00",
  },
  {
    key: "weight",
    header: "Weight (kg)",
    width: 18,
    required: true,
    format: "0.00",
  },
  {
    key: "shoeSize",
    header: "Shoe Size",
    width: 18,
    required: true,
    format: "@",
  },
  {
    key: "shirtSize",
    header: "Shirt Size",
    width: 18,
    required: false,
  },
  {
    key: "passportFilename",
    header: "Passport Filename",
    width: 36,
    required: false,
    format: "@",
  },
];

export const SPORT_ENTRY_TEMPLATE_COLUMNS:
  RegistrationTemplateColumn[] = [
  {
    key: "participantRef",
    header: "Participant Reference",
    width: 25,
    required: true,
    format: "@",
  },
  {
    key: "sportCode",
    header: "Sport Code",
    width: 24,
    required: true,
    format: "@",
  },
  {
    key: "eventCode",
    header: "Event Code",
    width: 28,
    required: false,
    format: "@",
  },
];
