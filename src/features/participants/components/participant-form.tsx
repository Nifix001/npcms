"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Fingerprint,
  ImagePlus,
  Loader2,
  School as SchoolIcon,
  Search,
  Trash2,
} from "lucide-react";

import { motion } from "motion/react";
import { toast } from "sonner";
import { z } from "zod";

import {
  get,
  useForm,
  useWatch,
  type FieldPath,
  type Resolver,
} from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";

import { useAdmin } from "@/providers/admin-provider";
import { useDebounce } from "@/hooks/use-debounce";

import { usePermissions } from "@/features/authorization/hooks/use-permissions";
import { PERMISSIONS } from "@/features/authorization/constants/permissions";

import type { School } from "@/features/schools/types/school.types";
import { useSchoolsQuery } from "@/features/schools/hooks/use-school-queries";
import { useStates } from "@/features/states/hooks/use-states";

import {
  participantSchema,
  participantDefaults,
  type ParticipantFormValues,
} from "../schemas/participant.schema";

import type { ParticipantDatabaseInput } from "../schemas/participant-database.schema";
import type { Participant } from "../types/participant.types";

import {
  useCurrentEdition,
  useParticipantMutations,
} from "../hooks/use-participant-queries";

import {
  useSportsCatalog,
} from "../hooks/use-sports-catalog";

const steps = [
  "Personal Information",
  "School Information",
  "Sports Information",
  "Documents",
  "Review",
];

// The edition is attached to the form so the submitted payload always carries it.
const formSchema = participantSchema.and(
  z.object({ editionId: z.string() })
);

type FormValues = ParticipantFormValues & { editionId: string };

const stepFields: FieldPath<FormValues>[][] = [
  [
    "surname", "firstName", "otherNames", "nickname", "dateOfBirth",
    "gender", "nationality", "placeOfBirth", "nin", "email", "phone",
  ],
  [
    "stateId", "schoolId", "schoolName", "schoolAddress",
    "admissionNumber", "yearAdmitted",
  ],
  [
    "hobbies",
    "height",
    "weight",
    "shoeSize",
    "shirtSize",
    "sportEntries",
  ],
  [], // Documents
  [], // Review
];

const outlineLinkClass =
  "inline-flex h-9 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring";

const REVIEW_HIDDEN_FIELDS = [
  "nin",
  "schoolId",
  "editionId",
  "passportPhoto",
  "signedForm",
];

interface ParticipantFormProps {
  participant?: Participant;
  initialSchool?: School;
}

export function ParticipantForm({
  participant,
  initialSchool,
}: ParticipantFormProps) {
  const router = useRouter();
  const { admin, isStateAdmin } = useAdmin();
  const { can, canAccessState } = usePermissions();

  const {
    createParticipant,
    updateParticipant,
    archiveParticipant,
  } = useParticipantMutations();

  const { data: edition } = useCurrentEdition();
  const { data: states = [], isPending: statesPending } = useStates();

  const [step, setStep] = useState(0);

  const [schoolSearch, setSchoolSearch] = useState("");
  const [schoolPage, setSchoolPage] = useState(1);

  const [deleteTarget, setDeleteTarget] =
    useState<Participant | null>(null);

  const isEditing = Boolean(participant);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema) as Resolver<FormValues>,

    defaultValues: participant
      ? {
          ...participantSchema.parse({
            ...participant,
            nin: "",
            sportEntries: [],
          }),
          editionId: edition?.id ?? "",
        }
      : {
          ...participantDefaults,

          stateId: isStateAdmin
            ? admin.stateUuid ?? ""
            : initialSchool?.stateId ?? "",

          schoolId: initialSchool?.id ?? "",
          schoolName: initialSchool?.name ?? "",
          schoolAddress: initialSchool?.address ?? "",
          editionId: edition?.id ?? "",
        },

    mode: "onTouched",
  });

  const {
    register,
    trigger,
    setValue,
    setError,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const values = useWatch({
    control: form.control,
  }) as FormValues;

  const selectedStateId = values.stateId ?? "";
  const debouncedSchoolSearch = useDebounce(schoolSearch);

  const { data: schoolResult, isPending: schoolsPending } =
    useSchoolsQuery({
      stateId: selectedStateId || "all",
      schoolType: "all",
      search: debouncedSchoolSearch,
      page: schoolPage,
      pageSize: 20,
    });

  const schools = schoolResult?.data ?? [];
  const schoolTotalPages = Math.max(
    1,
    schoolResult?.totalPages ?? 1
  );

  const {
    data: sportsCatalog,
    isPending: sportsLoading,
  } = useSportsCatalog(edition?.id ?? "");

  const availableSports = sportsCatalog?.sports ?? [];
  const availableEvents = sportsCatalog?.events ?? [];

  function handleSportToggle(
  sportId: string,
  checked: boolean
) {
  const current = values.sportEntries ?? [];

  const updated = checked
    ? [
        ...current,
        {
          sportId,
          eventId: null,
          attributes: {},
        },
      ]
    : current.filter(
        (entry) => entry.sportId !== sportId
      );

  setValue("sportEntries", updated, {
    shouldValidate: true,
    shouldDirty: true,
  });
}

function handleEventToggle(
    sportId: string,
    eventId: string,
    checked: boolean
  ) {
    const current = values.sportEntries ?? [];

    const otherSports = current.filter(
      (entry) => entry.sportId !== sportId
    );

    const currentSportEvents = current.filter(
      (entry) => entry.sportId === sportId
    );

    const updatedSportEvents = checked
      ? [
          ...currentSportEvents.filter(
            (entry) => entry.eventId !== null
          ),
          {
            sportId,
            eventId,
            attributes: {},
          },
        ]
      : currentSportEvents.filter(
          (entry) => entry.eventId !== eventId
        );

    setValue(
      "sportEntries",
      [
        ...otherSports,
        ...(updatedSportEvents.length
          ? updatedSportEvents
          : [
              {
                sportId,
                eventId: null,
                attributes: {},
              },
            ]),
      ],
      {
        shouldValidate: true,
        shouldDirty: true,
      }
    );
  }

  const canArchive =
    Boolean(participant) &&
    can(PERMISSIONS.PARTICIPANTS_ARCHIVE) &&
    canAccessState(participant!.stateId);

  // async function nextStep() {
  //   const valid = await trigger(stepFields[step], {
  //     shouldFocus: true,
  //   });

  //   if (valid) {
  //     setStep((previous) =>
  //       Math.min(previous + 1, steps.length - 1)
  //     );
  //   }
  // }
  async function nextStep() {
    const valid = await trigger(stepFields[step], {
      shouldFocus: true,
    });

    if (!valid) return;

    if (
      step === 0 &&
      !isEditing &&
      !/^\d{11}$/.test(form.getValues("nin"))
    ) {
      setError("nin", {
        type: "manual",
        message: "Enter your 11-digit NIN.",
      });

      return;
    }

    if (
      step === 2 &&
      (!form.getValues("sportEntries")?.length)
    ) {
      setError("sportEntries", {
        type: "manual",
        message: "Select at least one sport.",
      });

      return;
    }

    setStep((previous) =>
      Math.min(previous + 1, steps.length - 1)
    );
  }

  async function onSubmit(formValues: FormValues) {
    const editionId = formValues.editionId || edition?.id;

    if (!editionId) {
      toast.error("No active championship edition found.");
      return;
    }

    const input = {
      ...formValues,
      editionId,
    } as unknown as ParticipantDatabaseInput;

    try {
      const result = participant
        ? await updateParticipant.mutateAsync({
            id: participant.id,
            values: input,
          })
        : await createParticipant.mutateAsync(input);

      toast.success(
        participant
          ? "Participant updated successfully."
          : "Participant registered successfully."
      );

      router.push(`/participants/${result.id}`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save participant."
      );
    }
  }

  async function handleArchive(id: string) {
    try {
      await archiveParticipant.mutateAsync(id);

      toast.success(
        "Participant archived successfully."
      );

      setDeleteTarget(null);
      router.push("/participants");
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to archive participant."
      );
    }
  }

  function renderInput(
    name: FieldPath<FormValues>,
    label: string,
    type = "text",
    required = false
  ) {

    const error = get(errors, name) as { message?: string } | undefined;

    return (
      <div className="space-y-2">
        <Label htmlFor={name}>
          {label}
          {required && (
            <span className="ml-1 text-destructive">*</span>
          )}
        </Label>

        <Input
          id={name}
          type={type}
          {...register(name)}
          aria-invalid={Boolean(error)}
          placeholder={`Enter ${label.toLowerCase()}`}
        />

        {error && (
          <p className="text-xs text-destructive">
            {error?.message as string}
          </p>
        )}
      </div>
    );
  }

  function renderSelect(
    name: FieldPath<FormValues>,
    label: string,
    options: { value: string; label: string }[],
    locked = false
  ) {

    const error = get(errors, name) as { message?: string } | undefined;

    return (
      <div className="space-y-2">
        <Label htmlFor={name}>{label}</Label>

        <select
          id={name}
          {...register(name)}
          value={String(values[name as keyof FormValues] ?? "")}
          onChange={(event) => {
            const value = event.target.value;

            setValue(name, value as never, {
              shouldValidate: true,
              shouldDirty: true,
            });

            if (name === "stateId") {
              setValue("schoolId", "");
              setValue("schoolName", "");
              setValue("schoolAddress", "");
              setSchoolSearch("");
              setSchoolPage(1);
            }
          }}
          disabled={locked}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-60"
        >
          <option value="">Select {label.toLowerCase()}</option>

          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        {error?.message && (
          <p className="text-xs text-destructive">{error.message}</p>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link
        href="/participants"
        className="inline-flex h-9 items-center justify-center rounded-md px-3 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground"
      >
        <ArrowLeft className="mr-2 size-4" />
        Back to Participants
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {isEditing
              ? "Edit Participant"
              : "Register Participant"}
          </h1>

          <p className="mt-2 text-sm text-muted-foreground">
            National Principal Cup 2027 registration.
          </p>
        </div>

        {canArchive && participant && (
          <Button
            type="button"
            variant="outline"
            className="text-destructive"
            onClick={() => setDeleteTarget(participant)}
          >
            <Trash2 className="mr-2 size-4" />
            Archive Participant
          </Button>
        )}
      </div>

      <Card className="shadow-none">
        <CardContent className="p-5 sm:p-8">
          {/* Progress indicator */}
          <Progress
            value={((step + 1) / steps.length) * 100}
            className="mb-7 h-2"
          />

          <div className="mb-8 grid grid-cols-5 gap-2">
            {steps.map((label, index) => (
              <div
                key={label}
                className="flex flex-col items-center gap-2 text-center"
              >
                <div
                  className={cn(
                    "flex size-9 items-center justify-center rounded-full text-sm font-medium",
                    index <= step
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                >
                  {index < step ? (
                    <Check className="size-4" />
                  ) : (
                    index + 1
                  )}
                </div>

                <span className="hidden text-xs font-medium sm:block">
                  {label}
                </span>
              </div>
            ))}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();

              if (step < steps.length - 1) {
                void nextStep();
              } else {
                void handleSubmit(onSubmit, () => {
                  toast.error(
                    "Please review the registration fields."
                  );
                  setStep(0);
                })(event);
              }
            }}
          >
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <div>
                <h2 className="text-xl font-semibold">
                  {steps[step]}
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  Step {step + 1} of {steps.length}
                </p>
              </div>

              {/* Personal information */}
              {step === 0 && (
                <div className="grid gap-5 sm:grid-cols-2">
                  {renderInput("surname", "Surname", "text", true)}
                  {renderInput("firstName", "First Name", "text", true)}
                  {renderInput("otherNames", "Other Names")}
                  {renderInput("nickname", "Nickname")}
                  {renderInput("dateOfBirth", "Date of Birth", "date", true)}

                  {renderSelect("gender", "Gender", [
                    { value: "MALE", label: "Male" },
                    { value: "FEMALE", label: "Female" },
                  ])}

                  {renderInput("nationality", "Nationality", "text", true)}
                  {renderInput("placeOfBirth", "Place of Birth", "text", true)}
                  {renderInput(
                    "nin",
                    isEditing
                      ? "New NIN (leave blank to retain existing NIN)"
                      : "National Identification Number (Optional)",
                    "text",
                    false
                  )}
                  {isEditing && (
                    <p className="text-xs text-muted-foreground">
                      {participant?.ninLast4
                        ? `An NIN ending in ${participant.ninLast4} is already registered. Leave this field blank to retain it.`
                        : "No NIN is recorded, or it is unavailable. Leave blank only if the existing record should remain unchanged."}
                    </p>
                  )}
                  {renderInput("phone", "Phone Number", "tel")}
                  {renderInput("email", "Email Address", "email")}
                </div>
              )}

              {/* School information */}
              {step === 1 && (
                <div className="grid gap-5 sm:grid-cols-2">
                  {renderSelect(
                    "stateId",
                    statesPending ? "State / FCT (loading...)" : "State / FCT",
                    states.map((state) => ({
                      value: state.id,
                      label: state.name,
                    })),
                    isStateAdmin || isEditing || statesPending
                  )}

                  <div className="space-y-2">
                    <Label>
                      Registered School
                      <span className="ml-1 text-destructive">*</span>
                    </Label>

                    {!selectedStateId ? (
                      <div className="rounded-lg border border-dashed p-4 text-sm text-muted-foreground">
                        Select a state to see its registered schools.
                      </div>
                    ) : (
                      <div className="space-y-2 rounded-lg border p-3">
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

                          <Input
                            value={schoolSearch}
                            placeholder="Search school name, code or LGA..."
                            className="pl-9"
                            onChange={(event) => {
                              setSchoolSearch(event.target.value);
                              setSchoolPage(1);
                            }}
                          />
                        </div>

                        <div className="max-h-56 space-y-1 overflow-y-auto">
                          {schoolsPending ? (
                            <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                              <Loader2 className="size-4 animate-spin" />
                              Loading schools...
                            </div>
                          ) : schools.length ? (
                            schools.map((school) => {
                              const selected =
                                values.schoolId === school.id;

                              return (
                                <button
                                  key={school.id}
                                  type="button"
                                  onClick={() => {
                                    setValue("schoolId", school.id, {
                                      shouldValidate: true,
                                      shouldDirty: true,
                                    });

                                    setValue("schoolName", school.name, {
                                      shouldValidate: true,
                                    });

                                    if (edition) {
                                      setValue("editionId", edition.id);
                                    }

                                    setValue(
                                      "schoolAddress",
                                      school.address,
                                      { shouldValidate: true }
                                    );
                                  }}
                                  className={cn(
                                    "flex w-full items-center gap-3 rounded-md border p-2 text-left text-sm transition-colors hover:bg-accent",
                                    selected &&
                                      "border-primary bg-primary/5"
                                  )}
                                >
                                  <SchoolIcon className="size-4 shrink-0 text-primary" />

                                  <span className="min-w-0 flex-1">
                                    <span className="block truncate font-medium">
                                      {school.name}
                                    </span>
                                    <span className="block truncate text-xs text-muted-foreground">
                                      {school.school_code} · {school.lga}
                                    </span>
                                  </span>

                                  {selected && (
                                    <Check className="size-4 shrink-0 text-primary" />
                                  )}
                                </button>
                              );
                            })
                          ) : (
                            <p className="py-6 text-center text-sm text-muted-foreground">
                              No schools found.
                            </p>
                          )}
                        </div>

                        <div className="flex items-center justify-between pt-1">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label="Previous schools page"
                            disabled={schoolPage === 1}
                            onClick={() =>
                              setSchoolPage((p) => Math.max(1, p - 1))
                            }
                          >
                            <ChevronLeft className="size-4" />
                          </Button>

                          <span className="text-xs text-muted-foreground">
                            {schoolPage} / {schoolTotalPages}
                          </span>

                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            aria-label="Next schools page"
                            disabled={schoolPage >= schoolTotalPages}
                            onClick={() => setSchoolPage((p) => p + 1)}
                          >
                            <ChevronRight className="size-4" />
                          </Button>
                        </div>
                      </div>
                    )}

                    {values.schoolId && (
                      <p className="text-xs font-medium text-primary">
                        Selected: {values.schoolName}
                      </p>
                    )}

                    {errors.schoolId && (
                      <p className="text-xs text-destructive">
                        {errors.schoolId.message as string}
                      </p>
                    )}

                    <p className="text-xs text-muted-foreground">
                      Only schools registered in the selected state
                      are available.
                    </p>

                    <Link
                      href="/schools/new"
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Register a new school
                    </Link>
                  </div>

                  {renderInput(
                    "admissionNumber",
                    "Admission Number",
                    "text",
                    true
                  )}

                  {renderInput(
                    "yearAdmitted",
                    "Year Admitted",
                    "number",
                    true
                  )}

                  <div className="sm:col-span-2">
                    {renderInput(
                      "schoolAddress",
                      "School Address",
                      "text",
                      true
                    )}
                  </div>
                </div>
              )}

              {/* Sports information */}
              {/* {step === 2 && (
                <div className="grid gap-5 sm:grid-cols-2">
                  {renderInput("height", "Height (cm)", "number", true)}
                  {renderInput("weight", "Weight (kg)", "number", true)}
                  {renderInput("shoeSize", "Shoe Size", "text", true)}

                  {renderSelect(
                    "shirtSize",
                    "Shirt Size",
                    ["XS", "S", "M", "L", "XL", "XXL"].map((size) => ({
                      value: size,
                      label: size,
                    }))
                  )}

                  {renderSelect("position", "Playing Position", [
                    { value: "GOALKEEPER", label: "Goalkeeper" },
                    { value: "DEFENDER", label: "Defender" },
                    { value: "MIDFIELDER", label: "Midfielder" },
                    { value: "FORWARD", label: "Forward" },
                  ])}

                  {renderInput(
                    "jerseyNumber",
                    "Jersey Number",
                    "number",
                    true
                  )}

                  <div className="sm:col-span-2">
                    {renderInput("hobbies", "Hobbies")}
                  </div>
                </div>
              )} */}

              {/* Sports information */}
              {step === 2 && (
                <div className="space-y-6">

                  {/* General measurements */}
                  <div>
                    <h3 className="font-semibold">
                      General Athlete Measurements
                    </h3>

                    <p className="mt-1 text-sm text-muted-foreground">
                      Measurements are optional where they are not
                      applicable to a particular competition.
                    </p>

                    <div className="mt-4 grid gap-5 sm:grid-cols-2">
                      {renderInput("height", "Height (cm)", "number")}
                      {renderInput("weight", "Weight (kg)", "number")}
                      {renderInput("shoeSize", "Shoe Size")}

                      {renderSelect(
                        "shirtSize",
                        "Shirt Size",
                        ["XS", "S", "M", "L", "XL", "XXL"].map(
                          (size) => ({
                            value: size,
                            label: size,
                          })
                        )
                      )}
                    </div>
                  </div>

                  <div className="border-t pt-5">
                    <h3 className="font-semibold">
                      Sports and Competition Events
                    </h3>

                    <p className="mt-1 text-sm text-muted-foreground">
                      Select every sport in which the participant will compete.
                      A participant may register for multiple sports and events.
                    </p>
                  </div>

                  {sportsLoading ? (
                    <div className="flex items-center gap-2 py-6 text-sm text-muted-foreground">
                      <Loader2 className="size-4 animate-spin" />
                      Loading available sports...
                    </div>
                  ) : availableSports.length === 0 ? (
                    <div className="rounded-lg border border-dashed p-5 text-sm text-muted-foreground">
                      No active sports are currently configured for NPCMS.
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">

                      {availableSports.map((sport) => {
                        const selectedEntries =
                          values.sportEntries?.filter(
                            (entry) => entry.sportId === sport.id
                          ) ?? [];

                        const selected = selectedEntries.length > 0;

                        const events = availableEvents.filter(
                          (event) => event.sport_id === sport.id
                        );

                        return (
                          <div
                            key={sport.id}
                            className={cn(
                              "rounded-xl border p-4 transition-colors",
                              selected && "border-primary bg-primary/5"
                            )}
                          >
                            <label className="flex cursor-pointer items-start gap-3">
                              <input
                                type="checkbox"
                                checked={selected}
                                onChange={(event) =>
                                  handleSportToggle(
                                    sport.id,
                                    event.target.checked
                                  )
                                }
                                className="mt-1 size-4 accent-primary"
                              />

                              <span className="min-w-0 flex-1">
                                <span className="block font-medium">
                                  {sport.name}
                                </span>

                                <span className="block text-xs text-muted-foreground">
                                  {sport.sport_format.toLowerCase()}
                                </span>
                              </span>
                            </label>

                            {selected && events.length > 0 && (
                              <div className="mt-4 space-y-2 border-t pt-3">
                                <p className="text-xs font-medium">
                                  Competition events
                                </p>

                                {events.map((event) => {
                                  const eventSelected =
                                    selectedEntries.some(
                                      (entry) =>
                                        entry.eventId === event.id
                                    );

                                  return (
                                    <label
                                      key={event.id}
                                      className="flex cursor-pointer items-center gap-2 text-sm"
                                    >
                                      <input
                                        type="checkbox"
                                        checked={eventSelected}
                                        onChange={(e) =>
                                          handleEventToggle(
                                            sport.id,
                                            event.id,
                                            e.target.checked
                                          )
                                        }
                                        className="size-4 accent-primary"
                                      />

                                      <span>{event.name}</span>
                                    </label>
                                  );
                                })}

                                <p className="text-xs text-muted-foreground">
                                  Leave events unselected for general
                                  sport registration.
                                </p>
                              </div>
                            )}
                          </div>
                        );
                      })}

                    </div>
                  )}

                  {errors.sportEntries && (
                    <p className="text-sm text-destructive">
                      {errors.sportEntries.message}
                    </p>
                  )}

                  <div className="border-t pt-4">
                    {renderInput("hobbies", "Hobbies")}
                  </div>
                </div>
              )}


              {/* Documents */}
              {step === 3 && (
                <div className="space-y-5">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-4 rounded-xl border border-dashed p-6 text-center">
                      <ImagePlus className="mx-auto size-10 text-primary" />

                      <div className="space-y-3 rounded-lg border p-4">
                        <p className="font-medium">
                          Passport Photograph
                        </p>

                        <p className="text-sm text-muted-foreground">
                          Passport photographs are managed through the
                          Photo Management module after participant
                          registration.
                        </p>

                        {participant && (
                          <Link
                            href={`/photo-uploads?participant=${participant.id}`}
                            className={outlineLinkClass}
                          >
                            Manage Passport Photograph
                          </Link>
                        )}
                      </div>
                    </div>

                    <div className="space-y-3 rounded-lg border p-4">
                      <p className="font-medium">
                        Signed Registration Form
                      </p>

                      <p className="text-sm text-muted-foreground">
                        Upload the official signed registration form
                        through the Documents Management module after
                        participant registration.
                      </p>

                      <p className="text-xs text-muted-foreground">
                        The form must contain the signatures of the
                        School Principal, NSSF Sports Coordinator and
                        Commissioner for Education.
                      </p>

                      {participant && (
                        <Link
                          href={`/documents?participant=${participant.id}`}
                          className={outlineLinkClass}
                        >
                          Manage Registration Form
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-4 rounded-xl border bg-muted/30 p-5">
                    <Fingerprint className="size-8 shrink-0 text-primary" />

                    <div>
                      <h3 className="font-semibold">
                        Biometric Enrolment
                      </h3>

                      <p className="mt-2 text-sm text-muted-foreground">
                        Both thumbprints must be enrolled or a
                        documented exemption approved before
                        verification. Enrolment will be handled in the
                        Biometrics module.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Review */}
              {step === 4 && (
                <div className="space-y-5">
                  <div className="flex items-center gap-3 rounded-xl border bg-primary/5 p-4">
                    <ClipboardCheck className="size-8 text-primary" />

                    <div>
                      <h3 className="font-semibold">
                        Review Registration
                      </h3>

                      <p className="text-sm text-muted-foreground">
                        Confirm the participant information before
                        saving.
                      </p>
                    </div>
                  </div>

                 <div className="grid gap-4 sm:grid-cols-2">
                  {Object.entries(values)
                    .filter(
                      ([key]) => !REVIEW_HIDDEN_FIELDS.includes(key)
                    )
                    .map(([key, value]) => {
                      const text = String(value ?? "");

                      const entriesForReview =
                        key === "sportEntries" && Array.isArray(value)
                          ? (value as FormValues["sportEntries"])
                          : [];

                      return (
                        <div
                          key={key}
                          className="rounded-lg border p-3"
                        >
                          <p className="text-xs capitalize text-muted-foreground">
                            {key.replace(/([A-Z])/g, " $1")}
                          </p>

                          {key === "sportEntries" ? (
                            <div className="mt-2 space-y-2">
                              {entriesForReview.length > 0 ? (
                                entriesForReview.map((entry) => {
                                    const sport = availableSports.find(
                                      (item) => item.id === entry.sportId
                                    );

                                    const event = availableEvents.find(
                                      (item) => item.id === entry.eventId
                                    );

                                    return (
                                      <p
                                        key={`${entry.sportId}-${entry.eventId ?? "general"}`}
                                        className="text-sm font-medium"
                                      >
                                        {sport?.name ?? "Unknown sport"}
                                        {" — "}
                                        {entry.eventId
                                          ? event?.name ?? "Event unavailable"
                                          : "General registration"}
                                      </p>
                                    );
                                  })
                                ) : (
                                  <p className="text-sm text-muted-foreground">
                                    No sports selected
                                  </p>
                                )}
                              </div>
                            ) : (
                              <p className="mt-1 wrap-break-word text-sm font-medium">
                                {key === "stateId"
                                  ? states.find((s) => s.id === text)?.name ??
                                    (text || "Not provided")
                                  : text || "Not provided"}
                              </p>
                            )}
                          </div>
                        );
                      })}
                  </div>

                  <p className="text-sm text-muted-foreground">
                    The registration will be saved with pending
                    verification status.
                  </p>
                </div>
              )}
            </motion.div>

            {/* Form navigation */}
            <div className="mt-8 flex items-center justify-between gap-3 border-t pt-6">
              <Button
                type="button"
                variant="outline"
                disabled={step === 0}
                onClick={() => setStep((previous) => previous - 1)}
              >
                <ArrowLeft className="mr-2 size-4" />
                Previous
              </Button>

              <Button
                type="submit"
                disabled={
                  isSubmitting ||
                  createParticipant.isPending ||
                  updateParticipant.isPending
                }
              >
                {step === steps.length - 1
                  ? isEditing
                    ? "Save Changes"
                    : "Register Participant"
                  : "Continue"}

                {step < steps.length - 1 && (
                  <ArrowRight className="ml-2 size-4" />
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Archive confirmation */}
      <AlertDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => {
          if (!open) setDeleteTarget(null);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Archive participant?</AlertDialogTitle>

            <AlertDialogDescription>
              This will remove{" "}
              {deleteTarget
                ? `${deleteTarget.surname} ${deleteTarget.firstName}`
                : "this participant"}{" "}
              from the active participant directory. The record will
              be retained for audit purposes.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>

            <AlertDialogAction
              disabled={archiveParticipant.isPending}
              onClick={() => {
                if (deleteTarget) void handleArchive(deleteTarget.id);
              }}
              className="bg-destructive text-white hover:bg-destructive/90"
            >
              {archiveParticipant.isPending
                ? "Archiving..."
                : "Archive Participant"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}