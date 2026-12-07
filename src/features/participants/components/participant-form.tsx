"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Fingerprint,
  FileCheck,
  ImagePlus,
  ClipboardCheck,
} from "lucide-react";

import { motion } from "motion/react";
import { toast } from "sonner";

import {
  useForm,
  type FieldPath,
} from "react-hook-form";

import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

import {
  SchoolSelector,
} from "@/features/schools/components/school-selector";

import type {
  School,
} from "@/features/schools/types/school.types";
import { useAdmin } from "@/providers/admin-provider";
import { useNPCMSStore } from "@/stores/npcms-store";

import {
  NIGERIAN_STATES,
  getStateName,
} from "@/constants/states";

import {
  participantSchema,
  participantDefaults,
  type ParticipantFormValues,
} from "../schemas/participant.schema";

import type {
  Participant,
} from "../types/participant.types";

const steps = [
  "Personal Information",
  "School Information",
  "Sports Information",
  "Documents",
  "Review",
];

const stepFields: FieldPath<ParticipantFormValues>[][] = [
  [
    "surname",
    "firstName",
    "otherNames",
    "nickname",
    "dateOfBirth",
    "gender",
    "nationality",
    "placeOfBirth",
    "nin",
    "email",
    "phone",
  ],
  [
    "stateId",
    "schoolName",
    "schoolAddress",
    "admissionNumber",
    "yearAdmitted",
  ],
  [
    "hobbies",
    "height",
    "weight",
    "shoeSize",
    "shirtSize",
    "position",
    "jerseyNumber",
  ],
  [
    "stateId",
    "schoolId",
    "schoolName",
    "schoolAddress",
    "admissionNumber",
    "yearAdmitted",
  ],
  ["passportPhoto", "signedForm"],
  [],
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

  const addParticipant = useNPCMSStore(
    (state) => state.addParticipant
  );

  const updateParticipant = useNPCMSStore(
    (state) => state.updateParticipant
  );

  const [step, setStep] = useState(0);

  const [photoPreview, setPhotoPreview] = useState("");

  const isEditing = Boolean(participant);

  const form = useForm<ParticipantFormValues>({
    resolver: zodResolver(participantSchema),

    defaultValues: participant
      ? participantSchema.parse(participant)
      : {
        ...participantDefaults,

        stateId: isStateAdmin
          ? admin.stateId ?? ""
          : initialSchool?.stateId ?? "",

        schoolId: initialSchool?.id ?? "",
        schoolName: initialSchool?.name ?? "",
        schoolAddress: initialSchool?.address ?? "",
      },

    mode: "onTouched",
  });

  const {
    register,
    watch,
    trigger,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;

  const values = watch();

  async function nextStep() {
    const valid = await trigger(stepFields[step], {
      shouldFocus: true,
    });

    if (valid) {
      setStep((previous) =>
        Math.min(previous + 1, steps.length - 1)
      );
    }
  }

  function submit(data: ParticipantFormValues) {
    try {
      if (participant) {
        updateParticipant(participant.id, data, admin);

        toast.success("Participant updated successfully.");

        router.push(`/participants/${participant.id}`);
      } else {
        const created = addParticipant(data, admin);

        toast.success("Participant registered successfully.");

        router.push(`/participants/${created.id}`);
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save participant."
      );
    }
  }

  function renderInput(
    name: FieldPath<ParticipantFormValues>,
    label: string,
    type = "text",
    required = false
  ) {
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
          aria-invalid={Boolean(errors[name])}
          placeholder={`Enter ${label.toLowerCase()}`}
        />

        {errors[name] && (
          <p className="text-xs text-destructive">
            {errors[name]?.message}
          </p>
        )}
      </div>
    );
  }

  function renderSelect(
    name: FieldPath<ParticipantFormValues>,
    label: string,
    options: { value: string; label: string }[],
    locked = false
  ) {
    return (
      <div className="space-y-2">
        <Label htmlFor={name}>{label}</Label>

        <select
          id={name}
          {...register(name)}
          value={values[name]}
          onChange={(event) => {
            const value = event.target.value;

            setValue(name, value, {
              shouldValidate: true,
            });

            if (name === "stateId") {
              setValue("schoolId", "");
              setValue("schoolName", "");
              setValue("schoolAddress", "");
            }
          }}
          disabled={locked}
          className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-60"
        >
          <option value="">Select {label.toLowerCase()}</option>

          {options.map((option) => (
            <option
              key={option.value}
              value={option.value}
            >
              {option.label}
            </option>
          ))}
        </select>

        {errors[name] && (
          <p className="text-xs text-destructive">
            {errors[name]?.message}
          </p>
        )}
      </div>
    );
  }

  async function handleFile(
    file: File | undefined,
    field: "passportPhoto" | "signedForm"
  ) {
    if (!file) return;

    const allowedTypes =
      field === "passportPhoto"
        ? ["image/jpeg", "image/png", "image/webp"]
        : [
          "application/pdf",
          "image/jpeg",
          "image/png",
        ];

    if (!allowedTypes.includes(file.type)) {
      toast.error("Unsupported file format.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      toast.error("File must not exceed 5MB.");
      return;
    }

    // Only store the fictional file name in this prototype.
    setValue(field, file.name, {
      shouldValidate: true,
    });

    if (field === "passportPhoto") {
      const reader = new FileReader();

      reader.onload = () => {
        setPhotoPreview(String(reader.result));
      };

      reader.readAsDataURL(file);
    }

    toast.success("Demo file selected.");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">

      <Button variant="ghost">
        <Link href="/participants" className="flex items-center">
          <ArrowLeft className="mr-2 size-4" />
          Back to Participants
        </Link>
      </Button>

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
                  {index < step
                    ? <Check className="size-4" />
                    : index + 1}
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
                void handleSubmit(submit, () => {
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
                  {renderInput("nin", "National Identification Number")}
                  {renderInput("phone", "Phone Number", "tel")}
                  {renderInput("email", "Email Address", "email")}
                </div>
              )}

              {/* School information */}
              {step === 1 && (
                <div className="grid gap-5 sm:grid-cols-2">

                  {renderSelect(
                    "stateId",
                    "State / FCT",
                    NIGERIAN_STATES.map((state) => ({
                      value: state.code,
                      label: state.name,
                    })),
                    isStateAdmin || isEditing
                  )}


                  <div className="space-y-2">
                    <Label>
                      Registered School
                      <span className="ml-1 text-destructive">*</span>
                    </Label>

                    <SchoolSelector
                      stateId={values.stateId}
                      value={values.schoolId}
                      onChange={(school) => {
                        setValue("schoolId", school.id, {
                          shouldValidate: true,
                          shouldDirty: true,
                        });

                        setValue("schoolName", school.name, {
                          shouldValidate: true,
                        });

                        setValue("schoolAddress", school.address, {
                          shouldValidate: true,
                        });
                      }}
                    />

                    {errors.schoolId && (
                      <p className="text-xs text-destructive">
                        {errors.schoolId.message}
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
              {step === 2 && (
                <div className="grid gap-5 sm:grid-cols-2">
                  {renderInput("height", "Height (cm)", "number", true)}
                  {renderInput("weight", "Weight (kg)", "number", true)}
                  {renderInput("shoeSize", "Shoe Size", "text", true)}

                  {renderSelect(
                    "shirtSize",
                    "Shirt Size",
                    ["XS", "S", "M", "L", "XL", "XXL"].map(
                      (size) => ({ value: size, label: size })
                    )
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
              )}

              {/* Documents */}
              {step === 3 && (
                <div className="space-y-5">
                  <div className="grid gap-4 md:grid-cols-2">

                    <div className="space-y-4 rounded-xl border border-dashed p-6 text-center">

                      {photoPreview ? (
                        /* Temporary local preview */
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={photoPreview}
                          alt="Passport preview"
                          className="mx-auto size-28 rounded-lg object-cover"
                        />
                      ) : (
                        <ImagePlus className="mx-auto size-10 text-primary" />
                      )}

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
                          <Button variant="outline" >
                            <Link
                              href={`/photo-uploads?participant=${participant.id}`}
                              className="flex items-center"
                            >
                              Manage Passport Photograph
                            </Link>
                          </Button>
                        )}
                      </div>
                    </div>


                    <div className="space-y-3 rounded-lg border p-4">
                      <p className="font-medium">
                        Signed Registration Form
                      </p>

                      <p className="text-sm text-muted-foreground">
                        Upload the official signed registration
                        form through the Documents Management
                        module after participant registration.
                      </p>

                      <p className="text-xs text-muted-foreground">
                        The form must contain the signatures of
                        the School Principal, NSSF Sports
                        Coordinator and Commissioner for Education.
                      </p>

                      {participant && (
                        <Button
                          variant="outline"
                          onClick={() =>
                            router.push(
                              `/documents?participant=${participant.id}`
                            )
                          }
                        >
                          Manage Registration Form
                        </Button>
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
                        Both thumbprints must be enrolled or
                        a documented exemption approved before
                        verification. Enrolment will be handled
                        in the Biometrics module.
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
                        Confirm the participant information
                        before saving.
                      </p>
                    </div>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    {Object.entries(values)
                      .filter(([key]) =>
                        !["nin", "schoolId"].includes(key)
                      )
                      .map(([key, value]) => (
                        <div
                          key={key}
                          className="rounded-lg border p-3"
                        >
                          <p className="text-xs capitalize text-muted-foreground">
                            {key.replace(/([A-Z])/g, " $1")}
                          </p>

                          <p className="mt-1 wrap-break-word text-sm font-medium">
                            {key === "stateId"
                              ? getStateName(value)
                              : value || "Not provided"}
                          </p>
                        </div>
                      ))}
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
                onClick={() =>
                  setStep((previous) => previous - 1)
                }
              >
                <ArrowLeft className="mr-2 size-4" />
                Previous
              </Button>

              <Button
                type="submit"
                disabled={isSubmitting}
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
    </div>
  );
}
