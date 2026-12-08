
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  ArrowLeft,
  School as SchoolIcon,
  Save,
} from "lucide-react";

import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent } from "@/components/ui/card";

import { useAdmin } from "@/providers/admin-provider";
// import { useNPCMSStore } from "@/stores/npcms-store";
// import { NIGERIAN_STATES } from "@/constants/states";

import {
  // schoolSchema,
  schoolDefaults,
  type SchoolFormValues,
} from "../schemas/school.schema";

import type { School } from "../types/school.types";
import { useSchoolMutations } from "../hooks/use-school-queries";
import { schoolDatabaseSchema } from "../schemas/school-database.schema";
import { useStates } from "@/features/states/hooks/use-states";

export function SchoolForm({
  school,
}: {
  school?: School;
}) {
  const router = useRouter();
  const { admin, isStateAdmin } = useAdmin();

  const { data: states = [] } = useStates();

  // const addSchool = useNPCMSStore(
  //   (state) => state.addSchool
  // );

  // const updateSchool = useNPCMSStore(
  //   (state) => state.updateSchool
  // );


  const {
    register,
    control,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SchoolFormValues>({
    resolver: zodResolver(schoolDatabaseSchema),

    defaultValues: school
      ? {
          name: school.name,
          stateId: school.stateId,
          lga: school.lga,
          address: school.address,
          schoolType: school.schoolType,
          principalName: school.principalName,
          contactPerson: school.contactPerson,
          phone: school.phone,
          email: school.email,
        }
      : {
          ...schoolDefaults,
          stateId: isStateAdmin
            ? admin.stateId ?? ""
            : "",
        },
  });

  const stateId = useWatch({ control, name: "stateId" });

  // function submit(values: SchoolFormValues) {
  //   try {
  //     if (school) {
  //       updateSchool(school.id, values, admin);

  //       toast.success("School updated successfully.");

  //       router.push(`/schools/${school.id}`);
  //     } else {
  //       const created = addSchool(values, admin);

  //       toast.success("School registered successfully.");

  //       router.push(`/schools/${created.id}`);
  //     }
  //   } catch (error) {
  //     toast.error(
  //       error instanceof Error
  //         ? error.message
  //         : "Unable to save school."
  //     );
  //   }
  // }

  const { createSchool, updateSchool } = useSchoolMutations();

  async function onSubmit(values: SchoolFormValues) {
  try {
    const result = school
      ? await updateSchool.mutateAsync({ id: school.id, values })
      : await createSchool.mutateAsync(values);

      toast.success(
        school
          ? "School updated successfully."
          : "School registered successfully."
      );

      router.push(`/schools/${result.id}`);
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to save school."
      );
    }
  }

  function field(
    name: keyof SchoolFormValues,
    label: string,
    type = "text"
  ) {
    return (
      <div className="space-y-2">
        <Label htmlFor={name}>{label}</Label>

        <Input
          id={name}
          type={type}
          {...register(name)}
          placeholder={`Enter ${label.toLowerCase()}`}
          aria-invalid={Boolean(errors[name])}
        />

        {errors[name] && (
          <p className="text-xs text-destructive">
            {errors[name]?.message}
          </p>
        )}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">

      <Button variant="ghost">
        <Link href="/schools" className="flex items-center">
          <ArrowLeft className="mr-2 size-4" />
          Back to Schools
        </Link>
      </Button>

      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          {school ? "Edit School" : "Register School"}
        </h1>

        <p className="mt-2 text-sm text-muted-foreground">
          Manage school information for the championship.
        </p>
      </div>

      <Card className="shadow-none">
        <CardContent className="p-5 sm:p-8">

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-8"
          >
            <div className="flex items-center gap-3">
              <div className="flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <SchoolIcon className="size-6" />
              </div>

              <div>
                <h2 className="font-semibold">
                  School Information
                </h2>

                <p className="text-sm text-muted-foreground">
                  Basic school registration details.
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">

              {field("name", "School Name")}

              <div className="space-y-2">
                <Label htmlFor="stateId">
                  State / FCT
                </Label>

                <select
                  id="stateId"
                  // value={watch("stateId")}
                  value={stateId}
                  disabled={isStateAdmin || Boolean(school)}
                  onChange={(event) =>
                    setValue("stateId", event.target.value, {
                      shouldValidate: true,
                    })
                  }
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm disabled:opacity-60"
                >
                  <option value="">Select state</option>

                  {/* {NIGERIAN_STATES.map((state) => (
                    <option
                      key={state.code}
                      value={state.code}
                    >
                      {state.name}
                    </option>
                  ))} */}
                  {states?.map((state) => (
                    <option
                      key={state.id}
                      value={state.id}
                    >
                      {state.name}
                    </option>
                  ))}
                </select>

                {errors.stateId && (
                  <p className="text-xs text-destructive">
                    {errors.stateId.message}
                  </p>
                )}
              </div>

              {field("lga", "Local Government Area")}

              <div className="space-y-2">
                <Label htmlFor="schoolType">
                  School Type
                </Label>

                <select
                  id="schoolType"
                  {...register("schoolType")}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="PUBLIC">Public</option>
                  <option value="PRIVATE">Private</option>
                </select>
              </div>

              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="address">
                  School Address
                </Label>

                <Textarea
                  id="address"
                  {...register("address")}
                  placeholder="Enter complete school address"
                  rows={3}
                />

                {errors.address && (
                  <p className="text-xs text-destructive">
                    {errors.address.message}
                  </p>
                )}
              </div>
            </div>

            <div className="border-t pt-6">
              <h2 className="font-semibold">
                Contact Information
              </h2>

              <p className="mt-1 text-sm text-muted-foreground">
                Optional school administrative contacts.
              </p>

              <div className="mt-5 grid gap-5 sm:grid-cols-2">
                {field("principalName", "Principal Name")}
                {field("contactPerson", "Contact Person")}
                {field("phone", "Phone Number", "tel")}
                {field("email", "Email Address", "email")}
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t pt-6">
              <Button variant="outline" >
                <Link
                  href={school
                    ? `/schools/${school.id}`
                    : "/schools"}
                    className="flex items-center"
                >
                  Cancel
                </Link>
              </Button>

              <Button
                type="submit"
                // disabled={isSubmitting}
                disabled={isSubmitting || createSchool.isPending || updateSchool.isPending}
              >
                <Save className="mr-2 size-4" />

                {school
                  ? "Save Changes"
                  : "Register School"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
